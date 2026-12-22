import User from "./user.model.js";
import Address from "./address.model.js";

// One user has many addresses; each address belongs to one user.
// Adds a userId foreign key to the addresses table.
User.hasMany(Address, { foreignKey: "userId", onDelete: "CASCADE" });
Address.belongsTo(User, { foreignKey: "userId" });

export { User, Address };
