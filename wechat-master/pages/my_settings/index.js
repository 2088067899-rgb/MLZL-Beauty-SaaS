// pages/my_settings/index.js
const api = require('../../utils/api');
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    userInfo: {}
  },

  onLoad() {
    this.loadUserInfo();
  },

  onShow() {
    this.loadUserInfo();
  },

  loadUserInfo() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({ userInfo });
    }
  },

  changeAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        this.uploadAvatar(tempFilePath);
      }
    });
  },

  uploadAvatar(filePath) {
    const that = this;
    wx.showLoading({ title: '上传中...' });

    wx.uploadFile({
      url: `${BASE_URL}/upload/avatar`,
      filePath: filePath,
      name: 'file',
      success: async (res) => {
        try {
          const data = JSON.parse(res.data);
          if (data.url) {
            await api.updateUserProfile(that.data.userInfo.id, { avatar: data.url });
            const userInfo = { ...that.data.userInfo, avatar: data.url };
            wx.setStorageSync('userInfo', userInfo);
            that.setData({ userInfo });
            wx.hideLoading();
            wx.showToast({ title: '头像更新成功', icon: 'success' });
          }
        } catch (err) {
          wx.hideLoading();
          wx.showToast({ title: '头像更新失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '上传失败', icon: 'none' });
      }
    });
  },

  editNickname() {
    wx.showModal({
      title: '修改昵称',
      placeholderText: '请输入新昵称',
      editable: true,
      content: this.data.userInfo.nickname || '',
      success: async (res) => {
        if (res.confirm && res.content) {
          try {
            await api.updateUserProfile(this.data.userInfo.id, { nickname: res.content });
            const userInfo = { ...this.data.userInfo, nickname: res.content };
            wx.setStorageSync('userInfo', userInfo);
            this.setData({ userInfo });
            wx.showToast({ title: '修改成功', icon: 'success' });
          } catch (err) {
            wx.showToast({ title: err.message || '修改失败', icon: 'none' });
          }
        }
      }
    });
  },

  editPhone() {
    wx.showModal({
      title: '绑定手机号',
      placeholderText: '请输入手机号',
      editable: true,
      content: this.data.userInfo.phone || '',
      success: async (res) => {
        if (res.confirm && res.content) {
          const phone = res.content;
          if (!/^1[3-9]\d{9}$/.test(phone)) {
            wx.showToast({ title: '请输入正确的手机号', icon: 'none' });
            return;
          }
          try {
            await api.updateUserProfile(this.data.userInfo.id, { phone });
            const userInfo = { ...this.data.userInfo, phone };
            wx.setStorageSync('userInfo', userInfo);
            this.setData({ userInfo });
            wx.showToast({ title: '绑定成功', icon: 'success' });
          } catch (err) {
            wx.showToast({ title: err.message || '绑定失败', icon: 'none' });
          }
        }
      }
    });
  },

  bindWechatAccount() {
    wx.getUserProfile({
      desc: '用于绑定微信账号',
      success: (profileRes) => {
        wx.login({
          success: async (loginRes) => {
            if (loginRes.code) {
              const openid = loginRes.code.substring(0, 28);
              try {
                await api.bindWechat(this.data.userInfo.id, openid);
                const userInfo = { ...this.data.userInfo, openid };
                wx.setStorageSync('userInfo', userInfo);
                this.setData({ userInfo });
                wx.showToast({ title: '绑定成功', icon: 'success' });
              } catch (err) {
                wx.showToast({ title: err.message || '绑定失败', icon: 'none' });
              }
            }
          }
        });
      },
      fail: () => {
        wx.showToast({ title: '获取微信信息失败', icon: 'none' });
      }
    });
  }
});
