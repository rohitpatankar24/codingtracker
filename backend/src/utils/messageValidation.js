const VALID_TYPES = ['text', 'problem', 'solution'];

function validateMessagePayload({ type, text, problem, solution }) {
  if (!VALID_TYPES.includes(type)) {
    return 'Invalid message type';
  }
  if (type === 'text' && !text?.trim()) {
    return 'Message text cannot be empty';
  }
  if ((type === 'problem' || type === 'solution') && !problem?.title) {
    return 'A pinned/solved message needs a problem';
  }
  if ((type === 'problem' || type === 'solution') && !problem?.url) {
    return 'A pinned/solved message needs a problem link';
  }
  if (type === 'solution' && !solution?.code) {
    return 'A solution message needs code';
  }
  return null;
}

module.exports = { validateMessagePayload };
