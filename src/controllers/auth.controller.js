const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const sessionModel = require("../models/session.model");
const otpModel = require("../models/otp.model");
const { sendEmail } = require("../services/email.service");
const { generateOtp, getOtpHtml } = require("../utils/utils");

async function userRegister(req, res) {
  const { name, email, password } = req.body;

  const isUserAlreadyExists = await userModel.findOne({
    email,
  });

  if (isUserAlreadyExists) {
    return res.status(400).json({
      message: "User already exists",
    });
  }

  const user = await userModel.create({
    name,
    email,
    password,
  });

  const otp = generateOtp();
  const otpHtml = getOtpHtml(otp);
  const otpHash = await bcrypt.hash(otp, 12);

  await otpModel.create({
    email,
    user: user._id,
    otpHash,
  });
  await sendEmail(email, "OTP verification", `Your otp` ,otpHtml);

  return res.status(201).json({
    message: "User registered successfully",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      verified: user.verified,
    },
  });
}

async function userLogin(req, res) {
  const { email, password } = req.body;

  const user = await userModel
    .findOne({
      email,
    })
    .select("+password");

  if (!user) {
    return res.status(400).json({
      message: "User not found",
    });
  }

  if(!user.verified){
    return res.status(401).json({
      message:"Email is not verified"
    })
  }

  const isPassValid = await user.comparePassword(password);

  if (!isPassValid) {
    return res.status(401).json({
      message: "Invalid Password",
    });
  }

  const refreshToken = jwt.sign(
    {
      id: user.id,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    },
  );

  const hash = await bcrypt.hash(refreshToken, 12);

  const session = await sessionModel.create({
    user: user._id,
    refreshTokenHash: hash,
    ip: req.ip,
    userAgent: req.headers["user-agent"],
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  const accessToken = jwt.sign(
    {
      id: user.id,
      sessionId: session._id,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "15m",
    },
  );

  return res.status(200).json({
    message: "User logged in successfully",
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      accessToken,
    },
  });
}

async function getMe(req, res) {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(400).json({
      message: "token not found",
    });
  }

  const decoded = await jwt.verify(token, process.env.JWT_SECRET);

  const user = await userModel.findById(decoded.id);

  return res.status(200).json({
    message: "User found successfully",
    user,
  });
}

async function refreshToken(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(400).json({
      message: "refreshToken not found",
    });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    // 1. Find the session first
    const session = await sessionModel.findOne({
      user: decoded.id,
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({
        message: "Invalid refreshToken",
      });
    }

    // 2. Compare the incoming token with the stored hash
    const isRefreshTokenValid = await bcrypt.compare(
      refreshToken,
      session.refreshTokenHash,
    );

    if (!isRefreshTokenValid) {
      return res.status(401).json({
        message: "Invalid refreshToken",
      });
    }

    // 3. Create new access token
    const accessToken = jwt.sign(
      {
        id: decoded.id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "15m",
      },
    );

    // 4. Create new refresh token
    const refreshTokenNew = jwt.sign(
      {
        id: decoded.id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d",
      },
    );

    // 5. Hash new refresh token
    const refreshTokenNewHash = await bcrypt.hash(refreshTokenNew, 12);

    // 6. Replace old hash
    session.refreshTokenHash = refreshTokenNewHash;

    await session.save();

    // 7. Send new refresh token as cookie
    res.cookie("refreshToken", refreshTokenNew, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "Access token refreshed successfully",
      accessToken,
    });
  } catch (error) {
    return res.status(401).json({
      message: "Invalid refreshToken",
    });
  }
}

async function userLogout(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(400).json({
      message: "refreshToken not found",
    });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    const session = await sessionModel.findOne({
      user: decoded.id,
      revoked: false,
    });

    if (!session) {
      return res.status(401).json({
        message: "Invalid refreshToken",
      });
    }

    const isValid = await bcrypt.compare(
      refreshToken,
      session.refreshTokenHash,
    );

    if (!isValid) {
      return res.status(401).json({
        message: "Invalid refreshToken",
      });
    }

    session.revoked = true;

    await session.save();

    res.clearCookie("refreshToken");

    return res.status(200).json({
      message: "User logged out successfully",
    });
  } catch (error) {
    return res.status(401).json({
      message: "Invalid refreshToken",
    });
  }
}

async function userLogoutAll(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(400).json({
      message: "Invalid refreshToken",
    });
  }

  const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

  await sessionModel.updateMany(
    {
      user: decoded.id,
      revoked: false,
    },
    {
      revoked: true,
    },
  );

  res.clearCookie("refreshToken");

  return res.status(200).json({
    message: "User logged out from all devices",
  });
}

async function verifyEmail(req, res) {
  const { otp, email } = req.body;

  const otpDoc = await otpModel.findOne({
    email,
  });

  if (!otpDoc) {
    return res.status(404).json({
      message: "OTP not found or expired",
    });
  }

  const isOtpValid = await bcrypt.compare(
    otp,
    otpDoc.otpHash
  );

  if (!isOtpValid) {
    return res.status(401).json({
      message: "Invalid OTP",
    });
  }

  const user = await userModel.findByIdAndUpdate(otpDoc.user , {
    verified:true

  })

  await otpModel.deleteMany({
    user: otpDoc.user
  })

  return res.status(200).json({
    message: "Email verified successfully",
  });
}

module.exports = {
  userRegister,
  getMe,
  refreshToken,
  userLogout,
  userLogoutAll,
  userLogin,
  verifyEmail
};
