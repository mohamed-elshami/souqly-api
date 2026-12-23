import Joi from "joi";

let id = Joi.string().hex().length(24).required();

// Never trust a quantity or an id from the client.
let quantity = Joi.number().integer().min(1);

let addSchema = Joi.object({ product: id, quantity });

let idSchema = Joi.object({ id });

let updateSchema = Joi.object({ id, quantity: quantity.required() });

export { addSchema, idSchema, updateSchema };
