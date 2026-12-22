import { findAllUsers, createUser, findUserByEmail, createAddressForUser } from "../services/user.service.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import fs from "fs/promises";

//To get all users
export const getUsers = async (req, res) => {
  try {
    const users = await findAllUsers();
    return res.status(200).json({
      message: "Users fetched successfully",
      users,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

//To create a new user
export const postUser = async (req, res) => {
  try {
    const user = await createUser({
      ...req.body,
      profilePic: req.file ? req.file.filename : null,
    });
    return res.status(201).json({
      message: "User created successfully",
      user,
    });
  } catch (error) {
    // The file was already written to disk; remove it if the user was not saved.
    if (req.file) {
      await fs.unlink(req.file.path).catch(() => {});
    }
    return res.status(400).json({ message: error.message });
  }
};

//To add an address to a user
export const postAddress = async (req, res) => {
  try {
    const address = await createAddressForUser(req.params.userId, req.body);
    if (!address) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.status(201).json({ message: "Address added", address });
  } catch (error) {
    return res.status(400).json({ message: error.message });
  }
};

//To login a user
export const getUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    // Find user by email
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Password entered is incorrect" });
    }
    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, {
      expiresIn: "1h", // Token expires in 1 hour
    });

    // Return token and user data (excluding password)
    const { password: _removed, ...safeUser } = user.toJSON();
    return res.status(200).json({
      message: "Login successful",
      token,
      user: safeUser,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
