/**
 * Category Controller
 * Admin-only category management.
 * 
 * CATEGORY RULES:
 * - Category is classification ONLY
 * - Category has NO barcode, NO stock, NO ledger impact
 * - Soft-disable only, no hard delete
 */

const Category = require('../models/category.model');
const Item = require('../models/item.model');
const { logActivity } = require('../middleware');

/**
 * GET /api/categories
 * List all categories.
 */
const getCategories = async (req, res, next) => {
    try {
        const { includeInactive } = req.query;

        const query = includeInactive === 'true' ? {} : { isActive: true };

        const categories = await Category.find(query)
            .sort({ categoryName: 1 })
            .populate('createdBy', 'fullName');

        res.json({
            success: true,
            data: categories
        });
    } catch (error) {
        next(error);
    }
};

/**
 * POST /api/categories
 * Add new category.
 */
const createCategory = async (req, res, next) => {
    try {
        const { categoryName, description } = req.body;

        const category = new Category({
            categoryName,
            description,
            isActive: true,
            createdBy: req.user.userId
        });

        await category.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'CREATE_CATEGORY',
            entityType: 'Category',
            entityId: category._id,
            newValue: { categoryName },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.status(201).json({
            success: true,
            message: 'Category created successfully',
            data: category
        });
    } catch (error) {
        next(error);
    }
};

/**
 * GET /api/categories/:id
 * Get category details.
 */
const getCategoryById = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id)
            .populate('createdBy', 'fullName');

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        // Count products in this category
        const productCount = await Item.countDocuments({ categoryId: category._id });

        res.json({
            success: true,
            data: {
                ...category.toObject(),
                productCount
            }
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PUT /api/categories/:id
 * Update category.
 */
const updateCategory = async (req, res, next) => {
    try {
        const { categoryName, description } = req.body;

        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        const previousValue = { categoryName: category.categoryName };

        category.categoryName = categoryName || category.categoryName;
        category.description = description !== undefined ? description : category.description;

        await category.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'UPDATE_CATEGORY',
            entityType: 'Category',
            entityId: category._id,
            previousValue,
            newValue: { categoryName: category.categoryName },
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Category updated successfully',
            data: category
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/categories/:id/disable
 * Soft disable category.
 */
const disableCategory = async (req, res, next) => {
    try {
        const category = await Category.findById(req.params.id);

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        // Check if category has products
        const productCount = await Item.countDocuments({ categoryId: category._id });

        if (productCount > 0) {
            // Allow disable but warn
            category.isActive = false;
            await category.save();

            return res.json({
                success: true,
                message: `Category disabled. Note: ${productCount} products are still linked to this category.`,
                data: category
            });
        }

        category.isActive = false;
        await category.save();

        // Log activity
        await logActivity({
            userId: req.user.userId,
            action: 'DISABLE_CATEGORY',
            entityType: 'Category',
            entityId: category._id,
            ipAddress: req.clientInfo?.ipAddress
        });

        res.json({
            success: true,
            message: 'Category disabled successfully',
            data: category
        });
    } catch (error) {
        next(error);
    }
};

/**
 * PATCH /api/categories/:id/enable
 * Re-enable category.
 */
const enableCategory = async (req, res, next) => {
    try {
        const category = await Category.findByIdAndUpdate(
            req.params.id,
            { isActive: true },
            { new: true }
        );

        if (!category) {
            return res.status(404).json({
                success: false,
                message: 'Category not found'
            });
        }

        res.json({
            success: true,
            message: 'Category enabled successfully',
            data: category
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getCategories,
    createCategory,
    getCategoryById,
    updateCategory,
    disableCategory,
    enableCategory
};
