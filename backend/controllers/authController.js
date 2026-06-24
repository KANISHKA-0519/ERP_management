/**
 * Authentication: register, login, current user profile.
 */
const { validationResult } = require('express-validator');
const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { signToken } = require('../utils/jwt');

/** Public registration — admin, staff, and student (set DISABLE_ADMIN_REGISTER=true in .env to block admin signup). */
async function register(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }
    const { name, email, password, role } = req.body;

    if (role === 'admin' && process.env.DISABLE_ADMIN_REGISTER === 'true') {
      return res.status(403).json({
        message: 'Admin self-registration is disabled on this server.',
      });
    }

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
    });

    if (role === 'student') {
      const { rollNumber, department, program, yearOfStudy, phone } = req.body;
      if (!rollNumber || !department) {
        await User.findByIdAndDelete(user._id);
        return res.status(400).json({
          message: 'Students require rollNumber and department for profile',
        });
      }
      await StudentProfile.create({
        user: user._id,
        rollNumber: String(rollNumber).trim(),
        department: String(department).trim(),
        program: program || '',
        yearOfStudy: yearOfStudy || 1,
        phone: phone || '',
      });
    }

    const token = signToken(user._id, user.role);
    const safe = user.toSafeObject ? user.toSafeObject() : { ...user.toObject(), password: undefined };
    delete safe.password;

    let profile = null;
    if (role === 'student') {
      profile = await StudentProfile.findOne({ user: user._id }).populate('assignedStaff', 'name email');
    }

    res.status(201).json({
      message: 'Registered successfully',
      token,
      user: safe,
      studentProfile: profile,
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Duplicate key (email or roll number)' });
    }
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ message: 'Validation failed', errors: errors.array() });
    }
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user._id, user.role);
    const obj = user.toObject();
    delete obj.password;

    let studentProfile = null;
    if (user.role === 'student') {
      studentProfile = await StudentProfile.findOne({ user: user._id }).populate('assignedStaff', 'name email');
    }

    res.json({
      message: 'Login successful',
      token,
      user: obj,
      studentProfile,
    });
  } catch (err) {
    next(err);
  }
}

/** Current user (any authenticated role) */
async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    const obj = user.toObject();
    let studentProfile = null;
    if (user.role === 'student') {
      studentProfile = await StudentProfile.findOne({ user: user._id }).populate('assignedStaff', 'name email');
    }
    res.json({ user: obj, studentProfile });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me };
