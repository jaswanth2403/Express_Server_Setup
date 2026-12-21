import User from "../models/user.model.js";
import bycrypt from "bcrypt";


export const findAllUsers = () => {
  return User.findAll({ attributes: { exclude: ["password"] } });
};

export const createUser = async ({ name, age, email, password }) => {
  const user = await User.create({
    name,
    age,
    email,
    password: await bycrypt.hash(password, 10), // TODO: hash before saving (e.g. bcrypt)
    isLegalAge: Number(age) >= 18,
  });

  const { password: _removed, ...safeUser } = user.toJSON();
  return safeUser;
};


export const findUserByEmail = async (email) => {
  return await User.findOne({ where: { email } });
}
