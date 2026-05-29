var user = {};

user.get = function() {
  var json = wx.getStorageSync('user');
  if(typeof(json) != 'object')
    json = null;
  return json;
}
user.set = function(json) {
  wx.setStorageSync('user', json);
}
user.getToken = function() {
  var json = this.get();
  return json.token;
}
user.clear = function() {
  this.set('');
}
module.exports = user