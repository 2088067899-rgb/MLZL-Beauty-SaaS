const { API_BASE_URL: BASE_URL } = require('./config');

// 通用请求方法
function request(options) {
  return new Promise((resolve, reject) => {
    const token = wx.getStorageSync('token');
    const tenantId = wx.getStorageSync('switchTenantId');
    const userInfo = wx.getStorageSync('userInfo');

    const header = {
      'Content-Type': 'application/json',
      ...options.header
    };
    if (token) {
      header['Authorization'] = `Bearer ${token}`;
    }
    if (tenantId && userInfo && userInfo.role === 'super_admin') {
      header['x-tenant-id'] = tenantId;
    }

    wx.request({
      url: `${BASE_URL}${options.url}`,
      method: options.method || 'GET',
      data: options.data,
      header,
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else {
          reject(new Error(res.data?.message || `请求失败(${res.statusCode})`));
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

// 登录API
function login(username, password) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}/auth/login`,
      method: 'POST',
      data: { username, password },
      header: {
        'Content-Type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          if (res.data.access_token) {
            wx.setStorageSync('token', res.data.access_token);
          }
          // 存储用户信息和店铺信息
          const user = res.data.user || res.data;
          wx.setStorageSync('userInfo', user);
          wx.setStorageSync('tenantId', user.tenant_id || user.store_id || '');
          wx.setStorageSync('tenantName', user.merchant_name || '');
          
          const app = getApp();
          if (app) {
            app.globalData.userInfo = user;
            app.globalData.isLoggedIn = true;
            app.globalData.tenantId = user.tenant_id;
            app.globalData.tenantName = user.merchant_name;
          }
          resolve(user);
        } else {
          reject(new Error(res.data?.message || '登录失败'));
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

// 注册API
function register(nickname, phone, password, code) {
  return new Promise((resolve, reject) => {
    const data = {
      username: phone,
      nickname,
      phone
    };
    if (password) {
      data.password = password;
    }
    if (code) {
      data.code = code;
    }
    wx.request({
      url: `${BASE_URL}/auth/register`,
      method: 'POST',
      data,
      header: {
        'Content-Type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200 || res.statusCode === 201) {
          resolve(res.data);
        } else {
          reject(new Error(res.data?.message || '注册失败'));
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

// 请求后端发送验证码（验证码会打印在后端终端）
function generateVerificationCode(phone) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}/auth/send-code`,
      method: 'POST',
      data: { phone },
      header: {
        'Content-Type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data || { success: true, message: '验证码已发送，请查看后端终端' });
        } else {
          reject(new Error(res.data?.message || '发送失败'));
        }
      },
      fail: () => {
        reject(new Error('发送失败，请检查网络'));
      }
    });
  });
}

// 获取用户列表
function getUserList(page = 1, limit = 10) {
  return new Promise((resolve, reject) => {
    const token = wx.getStorageSync('token');
    wx.request({
      url: `${BASE_URL}/auth/users?page=${page}&limit=${limit}`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${token}`
      },
      success: (res) => {
        if (res.statusCode === 200) {
          resolve(res.data);
        } else {
          reject(new Error(res.data?.message || '获取失败'));
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

// 更新用户资料
function updateUserProfile(userId, data) {
  return request({
    url: `/auth/users/${userId}`,
    method: 'PUT',
    data
  });
}

// 获取用户信息
function getProfile() {
  return new Promise((resolve, reject) => {
    const token = wx.getStorageSync('token');
    wx.request({
      url: `${BASE_URL}/auth/profile`,
      method: 'GET',
      header: {
        'Authorization': `Bearer ${token}`
      },
      success: (res) => {
        if (res.statusCode === 200) {
          // 更新缓存的用户信息
          wx.setStorageSync('userInfo', res.data);
          if (res.data.tenant_id) {
            wx.setStorageSync('tenantId', res.data.tenant_id);
            wx.setStorageSync('tenantName', res.data.merchant_name || '');
          }
          resolve(res.data);
        } else {
          reject(new Error(res.data?.message || '获取失败'));
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
}

// 获取活动列表（进行中的活动）
function getActiveCampaigns() {
  return request({
    url: '/campaigns/active',
    method: 'GET'
  });
}

// 获取所有活动列表（分页）
function getCampaigns(params = {}) {
  return request({
    url: '/campaigns',
    method: 'GET',
    data: params
  });
}

// 获取活动详情
function getCampaignDetail(id) {
  return request({
    url: `/campaigns/${id}`,
    method: 'GET'
  });
}

// 获取客户列表
function getCustomerList(params = {}) {
  return request({
    url: '/customers/list',
    method: 'GET',
    data: params
  });
}

// 获取客户详情
function getCustomerDetail(id) {
  return request({
    url: `/customers/${id}`,
    method: 'GET'
  });
}

// 获取客户统计
function getCustomerStatistics() {
  return request({
    url: '/customers/statistics',
    method: 'GET'
  });
}

// 获取日报统计
function getDailyReport(params = {}) {
  return request({
    url: '/daily-report/user/' + (params.userId || '') + '/stats',
    method: 'GET',
    data: params
  });
}

// 获取所有用户日报
function getAllUsersDailyReport(date) {
  return request({
    url: '/daily-report/users',
    method: 'GET',
    data: date ? { date } : {}
  });
}

// 格式化图片URL
function formatImageUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${BASE_URL}${url}`;
}

// 更新活动
function updateCampaign(id, data) {
  return request({
    url: `/campaigns/${id}`,
    method: 'PATCH',
    data
  });
}

// 更新活动状态
function updateCampaignStatus(id, status) {
  return request({
    url: `/campaigns/${id}/status`,
    method: 'PATCH',
    data: { status }
  });
}

// 获取仪表盘统计数据
function getDashboardStatistics() {
  return request({
    url: '/campaigns/dashboard',
    method: 'GET'
  });
}

// 授权用户为管理员
function authorizeUser(userId, isAdmin) {
  return request({
    url: `/auth/users/${userId}/authorize`,
    method: 'PUT',
    data: { is_admin: isAdmin }
  });
}

// 删除用户
function deleteUser(userId) {
  return request({
    url: `/auth/users/${userId}/delete`,
    method: 'PUT'
  });
}

// 修改密码
function changePassword(oldPassword, newPassword) {
  const data = { newPassword };
  if (oldPassword) {
    data.oldPassword = oldPassword;
  }
  return request({
    url: '/auth/change-password',
    method: 'PUT',
    data
  });
}

// 手机号登录
function phoneLogin(phone, code) {
  return request({
    url: '/auth/phone-login',
    method: 'POST',
    data: { phone, code }
  });
}

// 发送登录验证码
function sendLoginCode(phone) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}/auth/send-code`,
      method: 'POST',
      data: { phone },
      header: {
        'Content-Type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data || { success: true, message: '验证码已发送' });
        } else {
          reject(new Error(res.data?.message || '发送失败'));
        }
      },
      fail: () => {
        reject(new Error('发送失败，请检查网络'));
      }
    });
  });
}

// 获取用户邀请码
function getInviteCode() {
  return request({
    url: '/rebate/invite-code',
    method: 'GET'
  });
}

// 获取返现余额
function getRebateBalance() {
  return request({
    url: '/rebate/balance',
    method: 'GET'
  });
}

// 获取返现记录
function getRebateRecords(page = 1, limit = 20) {
  return request({
    url: `/rebate/records?page=${page}&limit=${limit}`,
    method: 'GET'
  });
}

// 获取返现统计
function getRebateStatistics() {
  return request({
    url: '/rebate/statistics',
    method: 'GET'
  });
}

// 获取员工数据统计
function getStaffStatistics() {
  return request({
    url: '/staff/statistics',
    method: 'GET'
  });
}

// 获取员工统计数据
function getStaffStats(staffId) {
  return request({
    url: `/staff-stats/${staffId}`,
    method: 'GET'
  });
}

// 记录分享
function recordShare(staffId) {
  return request({
    url: `/staff-stats/share/${staffId}`,
    method: 'POST'
  });
}

// 记录浏览
function recordView(staffId) {
  return request({
    url: `/staff-stats/view/${staffId}`,
    method: 'POST'
  });
}

// 记录参与
function recordParticipate(staffId) {
  return request({
    url: `/staff-stats/participate/${staffId}`,
    method: 'POST'
  });
}

// 记录转化
function recordConversion(staffId, orderAmount, campaignId, campaignTitle, orderNo) {
  return request({
    url: '/staff-stats/conversion',
    method: 'POST',
    data: { 
      staff_id: staffId, 
      order_amount: orderAmount,
      campaign_id: campaignId,
      campaign_title: campaignTitle,
      order_no: orderNo
    }
  });
}

// ========== 微信登录和绑定 ==========

// 微信一键登录
function wechatLogin(code) {
  return request({
    url: '/auth/wechat-login',
    method: 'POST',
    data: { code }
  });
}

// staff首次绑定微信
function bindWechat(username, password, openid) {
  return request({
    url: '/auth/wechat-bind',
    method: 'POST',
    data: { username, password, openid }
  });
}

// Web管理后台登录
function webLogin(username, password) {
  return request({
    url: '/auth/web-login',
    method: 'POST',
    data: { username, password }
  });
}

// admin创建员工账号
function createStaff(data) {
  return request({
    url: '/auth/create-staff',
    method: 'POST',
    data
  });
}

// ========== 租户管理 API ==========

function getTenantList() {
  return request({
    url: '/tenants',
    method: 'GET'
  });
}

function getTenantDetail(id) {
  return request({
    url: `/tenants/${id}`,
    method: 'GET'
  });
}

function createTenant(data) {
  return request({
    url: '/tenants',
    method: 'POST',
    data
  });
}

function updateTenant(id, data) {
  return request({
    url: `/tenants/${id}`,
    method: 'PATCH',
    data
  });
}

function renewTenant(id, data) {
  return request({
    url: `/tenants/${id}/renew`,
    method: 'PUT',
    data
  });
}

function resetTenantPassword(tenantId, type) {
  return request({
    url: `/tenants/${tenantId}/reset-password`,
    method: 'POST',
    data: { type }
  });
}

function getTenantStatistics(tenantId) {
  return request({
    url: `/tenants/${tenantId}/statistics`,
    method: 'GET'
  });
}

function switchTenant(tenantId, tenantName) {
  wx.setStorageSync('switchTenantId', tenantId);
  wx.setStorageSync('switchTenantName', tenantName);
}

function clearSwitchTenant() {
  wx.removeStorageSync('switchTenantId');
  wx.removeStorageSync('switchTenantName');
}

function deleteTenant(id) {
  return request({
    url: `/tenants/${id}`,
    method: 'DELETE'
  });
}

function assignUserToTenant(tenantId, userId) {
  return request({
    url: `/tenants/${tenantId}/assign-user`,
    method: 'POST',
    data: { user_id: userId }
  });
}

function getTenantUsers(tenantId) {
  return request({
    url: `/tenants/${tenantId}/users`,
    method: 'GET'
  });
}

module.exports = {
  request,
  login,
  register,
  generateVerificationCode,
  getUserList,
  getProfile,
  updateUserProfile,
  getActiveCampaigns,
  getCampaigns,
  getCampaignDetail,
  formatImageUrl,
  updateCampaign,
  updateCampaignStatus,
  getDashboardStatistics,
  authorizeUser,
  deleteUser,
  getCustomerList,
  getCustomerDetail,
  getCustomerStatistics,
  getDailyReport,
  getAllUsersDailyReport,
  changePassword,
  phoneLogin,
  sendLoginCode,
  getInviteCode,
  getRebateBalance,
  getRebateRecords,
  getRebateStatistics,
  getStaffStatistics,
  getStaffStats,
  recordShare,
  recordView,
  recordParticipate,
  recordConversion,
  wechatLogin,
  bindWechat,
  webLogin,
  createStaff,
  getTenantList,
  getTenantDetail,
  createTenant,
  updateTenant,
  renewTenant,
  resetTenantPassword,
  getTenantStatistics,
  switchTenant,
  clearSwitchTenant,
  deleteTenant,
  assignUserToTenant,
  getTenantUsers,
  BASE_URL
};
