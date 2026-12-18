import mongoose from 'mongoose';

const PLACEHOLDER_PATTERN = /<username>|<password>|<db_password>|<cluster>|MY_MONGO_URI/i;

let inFlightConnection = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (inFlightConnection) {
    return inFlightConnection;
  }

  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is not defined in .env');
  }

  if (PLACEHOLDER_PATTERN.test(mongoUri)) {
    throw new Error(
      'MONGO_URI still contains template placeholders (<username>, <password>, <db_password>, or <cluster>). Replace them in server/.env with your real MongoDB Atlas credentials.'
    );
  }

  if (!mongoUri.startsWith('mongodb://') && !mongoUri.startsWith('mongodb+srv://')) {
    throw new Error('MONGO_URI must start with "mongodb://" or "mongodb+srv://"');
  }

  inFlightConnection = (async () => {
    try {
      const conn = await mongoose.connect(mongoUri);
      console.log(`MongoDB connected: ${conn.connection.host}`);
      return conn;
    } catch (error) {
      if (error.message?.includes('querySrv')) {
        console.error(
          `MongoDB connection error: ${error.message}. Verify your Atlas cluster hostname in MONGO_URI and ensure DNS SRV lookups are allowed.`
        );
      } else {
        console.error(`MongoDB connection error: ${error.message}`);
      }
      throw error;
    } finally {
      inFlightConnection = null;
    }
  })();

  return inFlightConnection;
};

export default connectDB;
