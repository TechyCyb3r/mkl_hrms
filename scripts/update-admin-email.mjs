import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '@/models/User';

// Load environment variables
dotenv.config({ path: '.env.local' });

async function updateAdminEmail() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI;
    
    if (!mongoUri) {
      console.error('❌ MONGODB_URI not found in environment variables');
      console.log('Please make sure .env.local file exists with MONGODB_URI');
      process.exit(1);
    }

    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(mongoUri);
    console.log('✅ Connected to MongoDB\n');

    // Update admin email from old to new
    const result = await User.findOneAndUpdate(
      { email: 'admin@hrms.com' },
      { 
        $set: { 
          email: 'admin@worksphere.com',
          updatedAt: new Date()
        } 
      },
      { new: true }
    );

    if (result) {
      console.log('✅ Admin email updated successfully!');
      console.log('   Old email: admin@hrms.com');
      console.log('   New email: admin@worksphere.com');
      console.log('\n📋 Updated User Details:');
      console.log(`   Name: ${result.firstName} ${result.lastName}`);
      console.log(`   Email: ${result.email}`);
      console.log(`   Role: ${result.role}`);
      console.log(`   Status: ${result.isActive ? 'Active' : 'Inactive'}`);
    } else {
      console.log('⚠️  No user found with email: admin@hrms.com');
      console.log('\n🔍 Checking if admin@worksphere.com already exists...');
      
      const existingNewAdmin = await User.findOne({ email: 'admin@worksphere.com' });
      if (existingNewAdmin) {
        console.log('✅ Admin with email admin@worksphere.com already exists!');
        console.log('   You can login with this email.');
      } else {
        console.log('❌ No admin user found. Please create an admin user first.');
      }
    }

    // Close connection
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error updating admin email:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
}

// Run the update
updateAdminEmail();