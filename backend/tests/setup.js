const dotenv = require('dotenv');

dotenv.config();

process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'business_management_test';
process.env.TZ = 'Asia/Kolkata';

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test_jwt_secret_key_for_vitest_only_32chars';
}
if (!process.env.MONGODB_URI) {
  process.env.MONGODB_URI = 'mongodb+srv://placeholder:placeholder@placeholder.mongodb.net/';
}
