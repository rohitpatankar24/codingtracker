const { customAlphabet } = require('nanoid');

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const generateGroupCode = customAlphabet(ALPHABET, 7);

module.exports = generateGroupCode;
