module.exports = {
  '/des/**': {
    target: process.env.DICE_BACKEND_URL || 'http://127.0.0.1:8080',
    rewrite: path => path.replace(/^\/des/, ''),
    changeOrigin: true,
  },
};
