import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema({
  fullname : {
    type : String,
    required : true
  },
  username: {
    type: String,
    required: true,
    lowercase: true,
    unique: true,
    trim : true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    unique: true,
    trim : true
  },
  password: {
    type: String,
    required: true,
  },
  refreshToken: {
    type: String,
    default : ""
  },
  avatarImage: {
    type: String,
    required: true,
  },
  coverImage: {
    type: String,
  },
  watchHistory : [ {
    type : mongoose.Schema.Types.ObjectId,
    ref : "Video"
  }]
}, { timestamps : true });


userSchema.pre("save", async function (next) {

  if( !this.isModified("password") ) return next() ;

  this.password= await bcrypt.hash(this.password, 10);
  next();

})

userSchema.methods.isPasswordCorrect = async function(password) {

  return await bcrypt.compare(password, this.password);

} 

userSchema.methods.generateAccessToken = async function(userId) {
  return jwt.sign({userId},
                   process.env.ACCESS_TOKEN_SECRET, 
                  {expiresIn : process.env.ACCESS_TOKEN_EXPIRY})
}

userSchema.methods.generateRefreshToken = async function(userId) {
  return jwt.sign({userId},
                   process.env.REFRESH_TOKEN_SECRET, 
                  {expiresIn : process.env.REFRESH_TOKEN_EXPIRY})
}

export const User = mongoose.model("User", userSchema);
