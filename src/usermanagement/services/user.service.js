import { User, Address } from "../models/index.js";
import bycrypt from "bcrypt";


// LEFT JOIN addresses: every user, with their addresses nested under "Addresses"
export const findAllUsers = () => {
  return User.findAll({
    attributes: { exclude: ["password"] },
    include: [{ model: Address, attributes: ["id", "street", "city"] }],
  });
};

export const createUser = async ({ name, age, email, password, profilePic }) => {
  const user = await User.create({
    name,
    age,
    email,
    password: await bycrypt.hash(password, 10),
    isLegalAge: Number(age) >= 18,
    profilePic,
  });

  const { password: _removed, ...safeUser } = user.toJSON();
  return safeUser;
};


export const findUserByEmail = async (email) => {
  return await User.findOne({ where: { email } });
}

// Returns null if the user doesn't exist
export const createAddressForUser = async (userId, { street, city }) => {
  const user = await User.findByPk(userId);
  if (!user) return null;
  return await Address.create({ userId, street, city });
};
