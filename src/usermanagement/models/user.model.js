import sequelize from "../../config/database/db.js";
import { DataTypes } from "sequelize";
const User = sequelize.define("User", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  age: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  isLegalAge: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  profilePic: {
    type: DataTypes.STRING, // stored filename, e.g. "9f3c...-.jpg"
    allowNull: true,
  },
},
{
  timestamps: true, // adds createdAt and updatedAt
});

export default User;
