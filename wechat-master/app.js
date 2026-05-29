// app.js
App({
  globalData: {
    baseUrl: require('./utils/config').API_BASE_URL,
    userInfo: null,
    isLoggedIn: false,
    tenantId: '',
    tenantName: ''
  },
  onLaunch(options) {
    console.log('App Launch', options);
    const userInfo = wx.getStorageSync('userInfo');
    const token = wx.getStorageSync('token');
    if (userInfo) {
      this.globalData.userInfo = userInfo;
      this.globalData.isLoggedIn = true;
      this.globalData.tenantId = userInfo.tenant_id || '';
      this.globalData.tenantName = userInfo.merchant_name || '';
    }
  },
  onShow(options) {
    console.log('App Show', options);
  }
});
