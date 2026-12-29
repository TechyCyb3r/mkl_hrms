const mongoose = require('mongoose');
mongoose.connect('mongodb+srv://himanshu_hrms:himanshu2004hrms@cluster0.fleabi4.mongodb.net/hrms-pro', { dbName: 'hrms', serverSelectionTimeoutMS: 10000 });

const db = mongoose.connection;
db.once('open', async () => {
  try {
    const companies = await db.collection('companies').find().toArray();
    console.log('Companies:', JSON.stringify(companies, null, 2));
    
    const departments = await db.collection('departments').find().toArray();
    console.log('Departments:', JSON.stringify(departments, null, 2));
    
    const empCount = await db.collection('employees').countDocuments();
    console.log('Employee count:', empCount);
    
    const userCount = await db.collection('users').countDocuments();
    console.log('User count:', userCount);
    
    const roles = await db.collection('users').distinct('role');
    console.log('Roles:', roles);
    
  } catch (err) {
    console.error('Error:', err);
  } finally {
    mongoose.disconnect();
  }
});