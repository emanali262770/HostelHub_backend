require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    // 1. Connect to Database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB Connected successfully.');

    // 2. Default Admin Credentials (Aap apni marzi se yahan change kar sakte hain)
    const adminData = {
      name: process.env.ADMIN_NAME || 'System Admin',
      email: process.env.ADMIN_EMAIL || 'admin@hostelhub.com',
      password: process.env.ADMIN_PASSWORD || 'admin123456',
      role: 'admin'
    };

    // 3. Check if Admin already exists
    const existingAdmin = await User.findOne({ email: adminData.email });
    if (existingAdmin) {
      console.log(`⚠️  Admin user with email "${adminData.email}" already exists!`);
      process.exit(0);
    }

    // 4. Create new Admin
    const admin = await User.create(adminData);

    console.log('====================================');
    console.log('✅ Admin User Successfully Created!');
    console.log(`👤 Name:     ${admin.name}`);
    console.log(`📧 Email:    ${admin.email}`);
    console.log(`🔑 Password: ${adminData.password}`);
    console.log(`🛡️  Role:     ${admin.role}`);
    console.log('====================================');

    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating admin user:', error.message);
    process.exit(1);
  }
};

seedAdmin();
