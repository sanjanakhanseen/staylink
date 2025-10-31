import mongoose from "mongoose";

const connectDB = async () => {
    try {
        // Check if already connected
        if (mongoose.connection.readyState === 1) {
            console.log("✅ Database already connected");
            return;
        }

        // Connection event handlers
        mongoose.connection.on('connected', () => {
            console.log("✅ Database Connected Successfully");
        });
        
        mongoose.connection.on('error', (err) => {
            console.error("❌ Database Connection Error:", err);
        });
        
        mongoose.connection.on('disconnected', () => {
            console.log("⚠️ Database Disconnected");
        });

        // Connect to MongoDB
        const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017';
        await mongoose.connect(`${mongoUri}/hotel-booking`, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            serverSelectionTimeoutMS: 5000, // Timeout after 5s instead of 30s
        });
        
        console.log("🔗 Attempting to connect to MongoDB...");
    } catch (error) {
        console.error("❌ Database connection failed:", error.message);
        // Don't throw error in development, just log it
        if (process.env.NODE_ENV === 'production') {
            throw error;
        }
    }
};

export default connectDB;
// Note: Do not use the '@' symbol in your database user's password.