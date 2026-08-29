const express = require("express");
const authController = require("../controllers/auth.controller")

const router = express.Router();

// POST: /api/auth/register
router.post("/register",authController.userRegister);

// POST: /api/auth/login
router.post("/login" , authController.userLogin)

// GET: /api/auth/getMe
router.get("/getMe" , authController.getMe )

// POST: /api/auth/refreshToken
router.post("/refreshToken" , authController.refreshToken)

// GET: /api/auth/logout
router.get("/logout", authController.userLogout) 

// GET: /api/auth/logout-all
router.get("/logout-all" , authController.userLogoutAll)

// GET: /api/auth/verify-email
router.get("/verify-email",authController.verifyEmail)

module.exports = router;
