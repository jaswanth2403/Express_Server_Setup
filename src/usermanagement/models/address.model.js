import sequelize from "../../config/database/db.js";
import { DataTypes } from "sequelize";

// Each address belongs to one user (linked through userId, added by the association in models/index.js).
const Address = sequelize.define("Address", {
  street: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  city: {
    type: DataTypes.STRING,
    allowNull: false,
  },
},
{
  timestamps: true,
});

export default Address;
