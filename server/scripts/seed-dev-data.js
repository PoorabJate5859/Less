/**
 * Development Seed Data Script
 * Creates sample data for frontend development, demo, and QA testing.
 * 
 * USAGE: node scripts/seed-dev-data.js
 * 
 * WARNING: This will clear existing data! Use only in development.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Models
const User = require('../models/user.model');
const Warehouse = require('../models/warehouse.model');
const Category = require('../models/category.model');
const Item = require('../models/item.model');
const Color = require('../models/color.model');
const Barcode = require('../models/barcode.model');
const Supplier = require('../models/supplier.model');
const Customer = require('../models/customer.model');
const StockLedger = require('../models/stockLedger.model');
const Invoice = require('../models/invoice.model');
const InvoiceItem = require('../models/invoiceItem.model');

// Config
const dbConfig = require('../config/database.config');
const barcodeConfig = require('../config/barcode.config');

const seedData = async () => {
    try {
        console.log('🌱 Starting seed data creation...\n');

        // Connect to database
        await mongoose.connect(dbConfig.uri, dbConfig.options);
        console.log('✅ Connected to MongoDB\n');

        // ==================== CLEAR EXISTING DATA ====================
        console.log('🗑️  Clearing existing data...');
        await Promise.all([
            User.deleteMany({}),
            Warehouse.deleteMany({}),
            Category.deleteMany({}),
            Item.deleteMany({}),
            Color.deleteMany({}),
            Barcode.deleteMany({}),
            Supplier.deleteMany({}),
            Customer.deleteMany({}),
            StockLedger.deleteMany({}),
            Invoice.deleteMany({}),
            InvoiceItem.deleteMany({})
        ]);
        console.log('✅ Existing data cleared\n');

        // ==================== 1. WAREHOUSES ====================
        console.log('📦 Creating warehouses...');
        const warehouses = await Warehouse.create([
            {
                warehouseName: 'Main Store',
                address: '123 Main Street, City Center',
                phone: '9876543210',
                isDefault: true,
                isActive: true
            },
            {
                warehouseName: 'Godown',
                address: '456 Industrial Area',
                phone: '9876543211',
                isDefault: false,
                isActive: true
            }
        ]);
        console.log(`✅ Created ${warehouses.length} warehouses\n`);

        // ==================== 2. USERS ====================
        console.log('👤 Creating users...');
        const adminPasswordHash = await bcrypt.hash('Admin@123', 10);
        const staffPasswordHash = await bcrypt.hash('Staff@123', 10);

        const users = await User.create([
            {
                username: 'admin',
                passwordHash: adminPasswordHash,
                fullName: 'System Admin',
                role: 'admin',
                warehouseId: null,
                isActive: true
            },
            {
                username: 'staff1',
                passwordHash: staffPasswordHash,
                fullName: 'Staff User 1',
                role: 'staff',
                warehouseId: warehouses[0]._id,
                isActive: true
            },
            {
                username: 'staff2',
                passwordHash: staffPasswordHash,
                fullName: 'Staff User 2',
                role: 'staff',
                warehouseId: warehouses[1]._id,
                isActive: true
            }
        ]);
        console.log(`✅ Created ${users.length} users`);
        console.log('   📝 Admin: admin / Admin@123');
        console.log('   📝 Staff: staff1 / Staff@123\n');

        // ==================== 3. CATEGORIES ====================
        console.log('📁 Creating categories...');
        const categories = await Category.create([
            { categoryName: 'T-Shirts', description: 'Cotton and polyester t-shirts', isActive: true, createdBy: users[0]._id },
            { categoryName: 'Jeans', description: 'Denim jeans and pants', isActive: true, createdBy: users[0]._id },
            { categoryName: 'Shirts', description: 'Formal and casual shirts', isActive: true, createdBy: users[0]._id },
            { categoryName: 'Accessories', description: 'Belts, caps, and more', isActive: true, createdBy: users[0]._id }
        ]);
        console.log(`✅ Created ${categories.length} categories\n`);

        // ==================== 4. PRODUCTS ====================
        console.log('🛍️  Creating products...');
        const products = await Item.create([
            { itemCode: 'TS001', itemName: 'Round Neck Basic Tee', categoryId: categories[0]._id, basePrice: 499, costPrice: 250, unit: 'pcs', isActive: true, createdBy: users[0]._id },
            { itemCode: 'TS002', itemName: 'V-Neck Premium Tee', categoryId: categories[0]._id, basePrice: 699, costPrice: 350, unit: 'pcs', isActive: true, createdBy: users[0]._id },
            { itemCode: 'JN001', itemName: 'Slim Fit Jeans', categoryId: categories[1]._id, basePrice: 1299, costPrice: 650, unit: 'pcs', isActive: true, createdBy: users[0]._id },
            { itemCode: 'JN002', itemName: 'Regular Fit Jeans', categoryId: categories[1]._id, basePrice: 1199, costPrice: 600, unit: 'pcs', isActive: true, createdBy: users[0]._id },
            { itemCode: 'SH001', itemName: 'Oxford Formal Shirt', categoryId: categories[2]._id, basePrice: 899, costPrice: 450, unit: 'pcs', isActive: true, createdBy: users[0]._id },
            { itemCode: 'AC001', itemName: 'Leather Belt', categoryId: categories[3]._id, basePrice: 599, costPrice: 300, unit: 'pcs', isActive: true, createdBy: users[0]._id }
        ]);
        console.log(`✅ Created ${products.length} products\n`);

        // ==================== 5. COLORS & BARCODES ====================
        console.log('🎨 Creating colors and barcodes...');

        const colorData = [
            // T-Shirt 1
            { itemId: products[0]._id, colorName: 'Black', colorCode: '#000000' },
            { itemId: products[0]._id, colorName: 'White', colorCode: '#FFFFFF' },
            { itemId: products[0]._id, colorName: 'Navy Blue', colorCode: '#000080' },
            // T-Shirt 2
            { itemId: products[1]._id, colorName: 'Grey', colorCode: '#808080' },
            { itemId: products[1]._id, colorName: 'Maroon', colorCode: '#800000' },
            // Jeans 1
            { itemId: products[2]._id, colorName: 'Dark Blue', colorCode: '#00008B' },
            { itemId: products[2]._id, colorName: 'Black', colorCode: '#000000' },
            // Jeans 2
            { itemId: products[3]._id, colorName: 'Light Blue', colorCode: '#ADD8E6' },
            // Shirt
            { itemId: products[4]._id, colorName: 'White', colorCode: '#FFFFFF' },
            { itemId: products[4]._id, colorName: 'Sky Blue', colorCode: '#87CEEB' },
            // Belt
            { itemId: products[5]._id, colorName: 'Brown', colorCode: '#8B4513' },
            { itemId: products[5]._id, colorName: 'Black', colorCode: '#000000' }
        ];

        const colors = [];
        const barcodes = [];

        for (let i = 0; i < colorData.length; i++) {
            const color = await Color.create({
                itemId: colorData[i].itemId,
                colorName: colorData[i].colorName,
                colorCode: colorData[i].colorCode,
                priceModifier: 0,
                isActive: true
            });
            colors.push(color);

            // Generate barcode (1:1 with color)
            const barcodeValue = `${barcodeConfig.prefix}${Date.now()}${i.toString().padStart(4, '0')}`;
            const barcode = await Barcode.create({
                colorId: color._id,
                barcodeValue,
                barcodeFormat: barcodeConfig.format,
                printCount: 0
            });
            barcodes.push(barcode);
        }
        console.log(`✅ Created ${colors.length} colors with barcodes\n`);

        // ==================== 6. SUPPLIERS ====================
        console.log('🏭 Creating suppliers...');
        const suppliers = await Supplier.create([
            { supplierName: 'ABC Textiles', contactPerson: 'Raj Kumar', phone: '9876543220', email: 'abc@textiles.com', address: '100 Textile Market', isActive: true, createdBy: users[0]._id },
            { supplierName: 'XYZ Garments', contactPerson: 'Amit Shah', phone: '9876543221', email: 'xyz@garments.com', address: '200 Garment Hub', isActive: true, createdBy: users[0]._id }
        ]);
        console.log(`✅ Created ${suppliers.length} suppliers\n`);

        // ==================== 7. CUSTOMERS ====================
        console.log('👥 Creating customers...');
        const customers = await Customer.create([
            { customerName: 'John Doe', phone: '9876543230', email: 'john@example.com', address: '10 Park Street', isActive: true, createdBy: users[0]._id },
            { customerName: 'Jane Smith', phone: '9876543231', email: 'jane@example.com', address: '20 Lake Road', isActive: true, createdBy: users[0]._id },
            { customerName: 'Walk-in Customer', phone: '', email: '', address: '', isActive: true, createdBy: users[0]._id }
        ]);
        console.log(`✅ Created ${customers.length} customers\n`);

        // ==================== 8. INITIAL STOCK ====================
        console.log('📊 Creating initial stock...');

        const stockEntries = [];
        for (let i = 0; i < barcodes.length; i++) {
            const qty = Math.floor(Math.random() * 50) + 20; // 20-70 units
            stockEntries.push({
                barcodeId: barcodes[i]._id,
                warehouseId: warehouses[0]._id,
                transactionType: 'IN',
                quantity: qty,
                runningBalance: qty,
                referenceType: 'MANUAL',
                referenceId: null,
                notes: 'Initial stock entry',
                createdBy: users[0]._id
            });
        }

        await StockLedger.create(stockEntries);
        console.log(`✅ Created ${stockEntries.length} stock entries\n`);

        // ==================== 9. SAMPLE INVOICE ====================
        console.log('🧾 Creating sample invoice...');

        const invoice = await Invoice.create({
            invoiceNumber: 'INV-20260126-0001',
            warehouseId: warehouses[0]._id,
            customerId: customers[0]._id,
            customerName: customers[0].customerName,
            customerPhone: customers[0].phone,
            invoiceDate: new Date(),
            subtotal: 2097,
            discountAmount: 100,
            taxAmount: 0,
            grandTotal: 1997,
            paymentMethod: 'CASH',
            paymentStatus: 'PAID',
            status: 'ACTIVE',
            returnStatus: 'NONE',
            createdBy: users[0]._id
        });

        // Invoice items
        await InvoiceItem.create([
            {
                invoiceId: invoice._id,
                barcodeId: barcodes[0]._id,
                itemId: products[0]._id,
                itemName: products[0].itemName,
                colorId: colors[0]._id,
                colorName: colors[0].colorName,
                quantity: 2,
                unitPrice: 499,
                discountPercent: 0,
                lineTotal: 998
            },
            {
                invoiceId: invoice._id,
                barcodeId: barcodes[4]._id,
                itemId: products[1]._id,
                itemName: products[1].itemName,
                colorId: colors[4]._id,
                colorName: colors[4].colorName,
                quantity: 1,
                unitPrice: 699,
                discountPercent: 0,
                lineTotal: 699
            }
        ]);

        // Deduct stock for invoice
        await StockLedger.create([
            {
                barcodeId: barcodes[0]._id,
                warehouseId: warehouses[0]._id,
                transactionType: 'SALE',
                quantity: -2,
                runningBalance: stockEntries[0].runningBalance - 2,
                referenceType: 'INVOICE',
                referenceId: invoice._id,
                createdBy: users[0]._id
            },
            {
                barcodeId: barcodes[4]._id,
                warehouseId: warehouses[0]._id,
                transactionType: 'SALE',
                quantity: -1,
                runningBalance: stockEntries[4].runningBalance - 1,
                referenceType: 'INVOICE',
                referenceId: invoice._id,
                createdBy: users[0]._id
            }
        ]);
        console.log(`✅ Created sample invoice: ${invoice.invoiceNumber}\n`);

        // ==================== SUMMARY ====================
        console.log('═══════════════════════════════════════════');
        console.log('🎉 SEED DATA CREATION COMPLETE!');
        console.log('═══════════════════════════════════════════\n');
        console.log('📊 Summary:');
        console.log(`   • Warehouses: ${warehouses.length}`);
        console.log(`   • Users: ${users.length}`);
        console.log(`   • Categories: ${categories.length}`);
        console.log(`   • Products: ${products.length}`);
        console.log(`   • Colors: ${colors.length}`);
        console.log(`   • Barcodes: ${barcodes.length}`);
        console.log(`   • Suppliers: ${suppliers.length}`);
        console.log(`   • Customers: ${customers.length}`);
        console.log(`   • Stock Entries: ${stockEntries.length + 2}`);
        console.log(`   • Sample Invoice: 1`);
        console.log('\n🔐 Login Credentials:');
        console.log('   Admin:  admin / Admin@123');
        console.log('   Staff:  staff1 / Staff@123');
        console.log('   Staff:  staff2 / Staff@123\n');

        await mongoose.connection.close();
        console.log('✅ Database connection closed');
        process.exit(0);

    } catch (error) {
        console.error('❌ Seed data creation failed:', error);
        await mongoose.connection.close();
        process.exit(1);
    }
};

// Run seed
seedData();
