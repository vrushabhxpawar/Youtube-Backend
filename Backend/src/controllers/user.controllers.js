import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiErrors.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { User } from "../models/user.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import mongoose, { mongo } from "mongoose";

const generateAccessTokenAndRefreshToken = async (userId) => {
  try {
    const user = await User.findById(userId);
    const accessToken = await user.generateAccessToken(user._id);
    const refreshToken = await user.generateRefreshToken(user._id);
    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      { $set: { refreshToken: refreshToken } },
      { new: true }
    );
    await updatedUser.save({ validateBeforeSave: false });
    return { accessToken, refreshToken };
  } catch (error) {
    throw new ApiError(
      500,
      "Something went wrong while generating access token and refresh token"
    );
  }
};

export const register = asyncHandler(async (req, res) => {
  const { fullname, email, password, username } = req.body;
  try {
    if (
      [fullname, email, password, username].some(
        (field) => field?.trim() === ""
      )
    ) {
      throw new ApiError(400, "All fields are required");
    }

    const existingUser = await User.findOne({
      $or: [{ username }, { email }],
    });

    if (existingUser) {
      throw new ApiError(409, "Email already registered");
    }

    const avatarLocalPath = req.files?.avatarImage[0]?.path;
    const coverImageLocalPath = req.files?.coverImage[0]?.path;

    if (!avatarLocalPath) {
      throw new ApiError(400, "Avatar is required");
    }
    const avatar = await uploadOnCloudinary(avatarLocalPath);
    const coverImage = await uploadOnCloudinary(coverImageLocalPath);

    if (!avatar) {
      throw new ApiError(400, "Avatar is required");
    }

    const user = await User.create({
      fullname,
      username,
      email,
      password,
      avatarImage: avatar.url,
      coverImage: coverImage?.url || "",
    });

    const { accessToken, refreshToken } =
      await generateAccessTokenAndRefreshToken(user._id);

    const createdUser = await User.findById(user._id).select("-password");

    if (!createdUser) {
      throw new ApiError(500, "Something went wrong while creating user");
    }

    const options = {
      httpOnly: true,
      secure: true,
    };

    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", refreshToken, options)
      .json(
        new ApiResponse(200, "User registered successfully", { createdUser })
      );
  } catch (error) {
    throw new ApiError(500, error.message);
  }
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      throw new ApiError(400, "All fields are required");
    }

    const user = await User.findOne({ email });

    if (!user) {
      throw new ApiError(404, "User does not exists");
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
      throw new ApiError(401, "Invalid user credentials");
    }

    const { accessToken, refreshToken } =
      await generateAccessTokenAndRefreshToken(user._id);

    const loggedInUser = await User.findById(user._id).select(
      "-password -refreshToken"
    );

    // The below option are for security purpose the cookies can be modified by frontend but the options
    //  can make it modifiable by only server
    const options = {
      httpOnly: true,
      secure: true,
    };

    return res
      .status(200)
      .cookie("accessToken", accessToken, options)
      .cookie("refreshToken", refreshToken, options)
      .json(
        200,
        {
          user: loggedInUser,
          accessToken,
          refreshToken,
        },
        "User logedIn successfully"
      );
  } catch (error) {
    console.log(error.message);
    throw new ApiError(500, "Something went wrong while logining");
  }
});

export const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(
    req.user._id,
    { $set: { refreshToken: undefined } },
    { new: true }
  );

  const options = {
    httpOnly: true,
    secure: true,
  };

  return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(200, {}, "User loggedOut successfully");
});

export const getCurrUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");

  if (!user) {
    throw new ApiError(400, "User does not exists");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, user, "Current user fetched successfully"));
});

export const updatePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (oldPassword === newPassword) {
    throw new ApiError(400, "Both fields contain same password");
  }

  const user = await User.findById(req.user);

  if (!user) {
    throw new ApiError(400, "Unauthorized request");
  }

  const isPasswordValid = await user.isPasswordCorrect(oldPassword);

  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid credentials");
  }

  user.password = newPassword;

  await user.save({ validateBeforeSave: true });

  return res
    .status(200)
    .json(new ApiResponse(200, "User password updated successfully", user));
});

export const updateAvatar = asyncHandler(async (req, res) => {
  const user = req.user;

  if (!user) {
    throw new ApiError(400, "Unauthorized request");
  }

  const avatarLocalPath = req.file?.path;

  if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar local path is missing");
  }

  const avatar = await uploadOnCloudinary(avatarLocalPath);

  const updateUserAvatar = await User.findByIdAndUpdate(
    user._id,
    {
      $set: { avatarImage: avatar.url },
    },
    {
      new: true,
    }
  );
  await updateUserAvatar.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(new ApiResponse(200, "User Avatar updated successfully", user));
});

export const updateCoverImage = asyncHandler(async (req, res) => {
  const user = req.user;

  if (!user) {
    throw new ApiError(400, "Unauthorized request");
  }

  const coverImageLocalPath = req.file?.path;

  if (!coverImageLocalPath) {
    throw new ApiError(400, "Cover Image local path is missing");
  }

  const coverImage = await uploadOnCloudinary(coverImageLocalPath);

  const updateUserCoverImage = await User.findByIdAndUpdate(
    user._id,
    {
      $set: { coverImage: coverImage.url },
    },
    {
      new: true,
    }
  );
  await updateUserCoverImage.save({ validateBeforeSave: false });

  return res
    .status(200)
    .json(
      new ApiResponse(200, "user cover image updated successfully", {}, true)
    );
});

export const updateUserDetails = asyncHandler(async (req, res) => {
  const { fullname, username } = req.body;
  try {
    const user = req.user;
    if (!user) {
      throw new ApiError(400, "Unauthorized request");
    }
    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      {
        $set: { fullname: fullname, username: username },
      },
      { new: true }
    );

    await updatedUser.save({ validateBeforeSave: false });

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          "User details updated successfully",
          updatedUser,
          true
        )
      );
  } catch (error) {
    throw new ApiError(
      500,
      "Something went wrong while updating user Details."
    );
  }
});

export const getUserChannelProfile = asyncHandler(async (req, res) => {
  const { username } = req.params;

  if (!username?.trim()) {
    throw new ApiError(400, "Username is missing");
  }

  const channel = await User.aggregate([
    {
      $match: {
        username: username,
      },
    },
    {
      $lookup: {
        from: "subscriptions", // collections from u want to join
        localField: "_id",
        foreignField: "channel",
        as: "subscribers",
      },
    },
    {
      $lookup: {
        from: "subscriptions", // collections from u want to join
        localField: "_id",
        foreignField: "subscriber",
        as: "subscribedTo"
      },
    },
    {
      $addFields : {
        subscribersCount : {
          $size : "$subscribers"
        },
        subscribedToChannelCount : {
          $size : "$subscribedTo"
        },
        isSubscribedToChannel : {
          $cond : {
            if : {$in : [req.user?._id, "$subsribers.subscriber"]},
            then : true,
            else : false
          }
        }
      }
    },
    {
      $project : {
        fullname : 1,
        username : 1,
        avatarImage : 1,
        coverImage : 1,
        subscribers : 1,
        subscribedToChannelCount : 1,
        isSubscribedToChannel : 1,
      }
    }
  ]);

  if(!channel?.length){
    throw new ApiError(404, "Channel does not exists")
  }

  return res
          .status(200)
          .json(new ApiResponse(200, channel[0], "User channel fetched successfully"))
});

export const getUserWatchHistory = asyncHandler( async( req, res ) => {

  const user = await User.aggregate([
    {
      $match : {
        _id : new mongoose.Types.ObjectId(req.user._id)
      }
    },
    {
      $lookup : {
        from : "videos",
        localField : "watchHistory",
        foreignField: "_id",
        as : "watchHistory",
        pipeline : [
          {
            $lookup : {
              from : "users",
              localField : "owner",
              foreignField : "_id",
              as : "owner",
              pipeline : [
                {
                  $project : {
                    fullname : 1,
                    username : 1,
                    avatar : 1
                  }
                }
              ]
            }
          },
          {
            $addFields: {
              owner : {
                $first : "$owner"
              }
            }
          }
        ]
      }
    }
  ])
  return res
          .status(200)
          .json(new ApiResponse(200, user[0].watchHistory, "Watch history fetched successfully"))
})
