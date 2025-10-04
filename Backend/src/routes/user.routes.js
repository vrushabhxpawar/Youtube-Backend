import { Router } from "express";
import { register,
         login,
         logout, 
         getCurrUser, 
         updatePassword, 
         updateAvatar, 
         updateCoverImage, 
         updateUserDetails, 
         getUserChannelProfile, 
         getUserWatchHistory } from "../controllers/user.controllers.js";
import { upload } from "../middlewares/multer.middleware.js";
import { verifyJWT  } from "../middlewares/auth.middlewares.js"

const router = Router();

router.route("/register").post(
  upload.fields([
    {
      name: "avatarImage",
      maxCount: 1,
    },
    {
      name: "coverImage",
      maxCount: 1,
    },
  ]),
  register
);

router
  .route("/login")
  .post( upload.none() , login)

router  
  .route("/logout")
  .post(verifyJWT, logout)

router
  .route("/getCurrUser")
  .get(verifyJWT, getCurrUser)

router
  .route("/updatePassword")
  .put(verifyJWT, updatePassword)

router  
  .route("/updateUserAvatar")
  .put(verifyJWT, upload.single("avatarImage"), updateAvatar);

router
  .route("/updateUserCoverImage")
  .put(verifyJWT, upload.single("coverImage"), updateCoverImage)
  
router
  .route("/updateUserDetails")
  .post(verifyJWT, upload.none() , updateUserDetails)

router  
  .route("/c/:username")
  .get(verifyJWT, getUserChannelProfile)

router
  .route("/getUserWatchHistory")
  .get(verifyJWT, getUserWatchHistory)
  
export default router;
