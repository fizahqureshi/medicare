const mongoose = require("mongoose");

/*
  This function connects database
  It automatically picks local or atlas based on env
*/

const connectDB = async () => {
    try {
        const localUri = process.env.MONGO_LOCAL;
        const atlasUri = process.env.MONGO_ATLAS;
        const uri = localUri || atlasUri;

        if (!uri) {
            throw new Error("Missing MongoDB URI. Set MONGO_LOCAL or MONGO_ATLAS in .env");
        }

        await mongoose.connect(uri);

        const dbMode = localUri ? "LOCAL" : "ATLAS";
        console.log(`MongoDB Connected Successfully (${dbMode})`);
    } catch (error) {
        console.error("MongoDB Connection Failed:", error.message);
        process.exit(1);
    }
};

module.exports = connectDB;
