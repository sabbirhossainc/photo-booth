const bcrypt = require('bcrypt');
const db = require('../config/database');

/**
 * User model for handling user-related database operations
 */
class User {
  /**
   * Create a new user
   * @param {Object} userData - User data (name, email, password)
   * @returns {Object} Created user
   */
  static async create(userData) {
    // Check if email already exists
    const existingUser = await db.users.findOne({ email: userData.email });
    
    if (existingUser) {
      throw new Error('Email already in use');
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(userData.password, salt);
    
    // Create user. The unique email index also catches a signup that races
    // past the check above.
    let user;
    try {
      user = await db.users.insert({
        name: userData.name,
        email: userData.email,
        password: hashedPassword,
        avatar: null,
        bio: '',
        createdAt: new Date()
      });
    } catch (error) {
      if (error.code === 11000) {
        throw new Error('Email already in use');
      }
      throw error;
    }
    
    // Return user without password
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }
  
  /**
   * Find a user by email
   * @param {String} email - User email
   * @returns {Object} Found user
   */
  static async findByEmail(email) {
    return await db.users.findOne({ email });
  }
  
  /**
   * Find the shared demo account (created by the seed script)
   * @returns {Object|null} Demo user
   */
  static async findDemo() {
    return await db.users.findOne({ isDemo: true });
  }

  /**
   * Find a user by ID
   * @param {String} id - User ID
   * @returns {Object} Found user
   */
  static async findById(id) {
    return await db.users.findOne({ _id: id });
  }
  
  /**
   * Find many users in one query
   * @param {String[]} ids - User IDs
   * @returns {Object[]} Found users (missing ids are simply absent)
   */
  static async findByIds(ids) {
    if (!ids.length) return [];
    return await db.users.find({ _id: { $in: ids } });
  }

  /**
   * Update user profile
   * @param {String} id - User ID
   * @param {Object} updateData - Data to update
   * @returns {Number} Number of updated records
   */
  static async update(id, updateData) {
    return await db.users.update(
      { _id: id },
      { $set: updateData }
    );
  }
  
  /**
   * Update user avatar
   * @param {String} id - User ID
   * @param {String} avatarUrl - Cloudinary image URL
   * @param {String} avatarPublicId - Cloudinary public id
   * @returns {Number} Number of updated records
   */
  static async updateAvatar(id, avatarUrl, avatarPublicId) {
    return await db.users.update(
      { _id: id },
      { $set: { avatar: avatarUrl, avatarPublicId } }
    );
  }
  
  /**
   * Compare provided password with stored hash
   * @param {String} password - Plain text password
   * @param {String} hashedPassword - Hashed password
   * @returns {Boolean} Whether passwords match
   */
  static async comparePassword(password, hashedPassword) {
    return await bcrypt.compare(password, hashedPassword);
  }
}

module.exports = User;