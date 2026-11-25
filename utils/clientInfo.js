const getIp = (req) => {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = forwarded || req.socket.remoteAddress || 'unknown';
  return raw.toString().split(',')[0].trim();
};

const getUserAgent = (req) => req.headers['user-agent'] || 'unknown';

module.exports = { getIp, getUserAgent };
