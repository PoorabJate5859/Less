/**
 * Product Controller (Item)
 * Product CRUD operations.
 * 
 * CRITICAL RULES:
 * - Product is a LOGICAL GROUP only
 * - Product has NO barcode (barcode is at COLOR level)
 * - Product has NO direct stock (stock is color-wise via barcode)
 * - categoryId is REQUIRED
 * - No stock operations here
 */

const Item = require('../models/item.model');
const Color = require('../models/color.model');
const Category = require('../models/category.model');
const { logActivity } = require('../middleware');

/**
 * GET /api/products
 * List all products with optional filters.
 */
const getProducts = async (req, res, next) => {
    try {
        const { categoryId, search, includeInactive, limit = 50, skip = 0 } = req.query;

        const query = {};

        // Active filter
        if (includeInactive !== 'true') {
            query.isActive = true;
        }

        // Category filter
        if (categoryId) {
            query.categoryId = categoryId;
        }

        // Search filter
        if (search) {
            query.$or = [
                { itemName: { $regex: search, $options: 'i' } },
                { itemCode: { $regex: search, $options: 'i' } }
            ];
        }

        const products = await Item.find(query)
            .sort({ itemName: 1 })
            .skip(parseInt(skip))
            .limit(parseInt(limit))
            .populate('categoryId', 'categoryName')
            .populate('createdBy', 'fullName');

        const total = await Item.countDocuments(query);

        res.json({
            success: true,
            data: products,
            pagination: {
                total,
                limit: parseInt(limit),
                skip: parseInt(skip)
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/products
 * Create new product.
 */
const createProduct = async (req, res, next) => {
    try {
        const { itemCode, itemName, categoryId, basePrice, costPrice, hsnCode, unit, description, imageUrl } = req.body;

        // Validate category exists
        const category = await Category.findById(categoryId);
        if (!category) {
            return res.status(400).json({
                success: false,
                message: 'Invalid category ID'
            });
        }

        const product = new Item({
            itemCode,
            itemName,
            categoryId,
            basePrice,
            costPrice: costPrice || 0,
            hsnCode,
            unit: unit || 'pcs',
            description,
            imageUrl,
            isActive: true,
            createdBy: req.user.userId
        });

        await product.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CREATE_PRODUCT',
            entityType: 'Item',
            entityId: product._id,
            newValue: { itemCode, itemName, categoryId },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.status(201).json({
            success: true,
            message: 'Product created successfully',
            data: product
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/products/:id
 * Get product details with colors.
 */
const getProductById = async (req, res, next) => {
    try {
        const product = await Item.findById(req.params.id)
            .populate('categoryId', 'categoryName')
            .populate('createdBy', 'fullName');

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Get colors for this product
        const colors = await Color.find({ itemId: product._id })
            .populate({
                path: '_id',
                model: 'Barcode',
                localField: '_id',
                foreignField: 'colorId',
                as: 'barcode'
            });

        res.json({
            success: true,
            data: {
                ...product.toObject(),
                colors
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/products/:id
 * Update product.
 */
const updateProduct = async (req, res, next) => {
    try {
        const { itemName, categoryId, basePrice, costPrice, hsnCode, unit, description, imageUrl } = req.body;

        const product = await Item.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Validate category if changing
        if (categoryId && categoryId !== product.categoryId.toString()) {
            const category = await Category.findById(categoryId);
            if (!category) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid category ID'
                });
            }
            product.categoryId = categoryId;
        }

        const previousValue = {
            itemName: product.itemName,
            basePrice: product.basePrice
        };

        // Update fields (itemCode is IMMUTABLE)
        if (itemName) product.itemName = itemName;
        if (basePrice !== undefined) product.basePrice = basePrice;
        if (costPrice !== undefined) product.costPrice = costPrice;
        if (hsnCode !== undefined) product.hsnCode = hsnCode;
        if (unit) product.unit = unit;
        if (description !== undefined) product.description = description;
        if (imageUrl !== undefined) product.imageUrl = imageUrl;

        await product.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'UPDATE_PRODUCT',
            entityType: 'Item',
            entityId: product._id,
            previousValue,
            newValue: { itemName: product.itemName, basePrice: product.basePrice },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Product updated successfully',
            data: product
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/products/:id/disable
 * Soft disable product.
 */
const disableProduct = async (req, res, next) => {
    try {
        const product = await Item.findById(req.params.id);

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        // Check for active colors
        const activeColors = await Color.countDocuments({
            itemId: product._id,
            isActive: true
        });

        product.isActive = false;
        await product.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'DISABLE_PRODUCT',
            entityType: 'Item',
            entityId: product._id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: activeColors > 0
                ? `Product disabled. Note: ${activeColors} active colors exist.`
                : 'Product disabled successfully'
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/products/:id/enable
 * Re-enable product.
 */
const enableProduct = async (req, res, next) => {
    try {
        const product = await Item.findByIdAndUpdate(
            req.params.id,
            { isActive: true },
            { new: true }
        );

        if (!product) {
            return res.status(404).json({
                success: false,
                message: 'Product not found'
            });
        }

        res.json({
            success: true,
            message: 'Product enabled successfully',
            data: product
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProducts,
    createProduct,
    getProductById,
    updateProduct,
    disableProduct,
    enableProduct
};
