// pages/campaign_detail/index.js
const api = require('../../utils/api');
const BASE_URL = require('../../utils/config').API_BASE_URL;

const logBrowse = (action, targetType, targetId, targetTitle) => {
  const userInfo = wx.getStorageSync('userInfo');
  if (!userInfo || !userInfo.id) return;
  
  wx.request({
    url: `${BASE_URL}/browse-logs/create`,
    method: 'POST',
    header: { 'Content-Type': 'application/json' },
    data: {
      user_id: userInfo.id,
      user_nickname: userInfo.nickname || null,
      user_phone: userInfo.phone || null,
      action: action,
      target_type: targetType,
      target_id: targetId,
      target_title: targetTitle
    },
    fail: () => {}
  });
};

const validateInviteCode = (code) => {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${BASE_URL}/rebate/validate-code`,
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data: { code },
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          resolve(res.data);
        } else {
          reject(new Error(res.data?.message || '邀请码无效'));
        }
      },
      fail: (err) => {
        reject(err);
      }
    });
  });
};

Page({
  data: {
    campaignId: null,
    campaign: {},
    bannerImages: [],
    detailImages: [],
    currentSwiperIndex: 0,
    isCollected: false,
    virtualData: {
      views: 0,
      shares: 0,
      registrations: 0,
      payments: 0
    },
    virtualTagList: [],
    scrollNotice: true,
    noticeList: [
      '恭喜 用户138****8888 报名成功',
      '恭喜 用户156****6666 浏览了此活动',
      '恭喜 用户177****9999 支付成功',
      '恭喜 用户135****5555 分享成功'
    ],
    merchantStats: {
      goods: 28,
      sales: '10万+',
      rating: '99%'
    },
    inviteCode: '',
    inviteCodeStatus: '',
    inviterName: '',
    inviterId: '',
    currentUserId: ''
  },

  onLoad(options) {
    if (options.id) {
      this.setData({ campaignId: options.id });
      this.loadCampaignDetail(options.id);
    }
    
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo && userInfo.id) {
      this.setData({ currentUserId: userInfo.id });
    }

    if (options.code) {
      const code = options.code.toUpperCase();
      this.setData({ inviteCode: code });
      this.validateInviteCodeFromUrl(code);
    }
  },

  validateInviteCodeFromUrl(code) {
    const { currentUserId } = this;
    validateInviteCode(code).then(res => {
      if (res.valid) {
        if (res.inviter_id === currentUserId) {
          this.setData({ 
            inviteCodeStatus: 'self',
            inviterName: '',
            inviterId: ''
          });
        } else {
          this.setData({ 
            inviteCodeStatus: 'valid',
            inviterName: res.inviter_name || '好友',
            inviterId: res.inviter_id || ''
          });
          api.recordView(res.inviter_id).catch(() => {});
        }
      }
    }).catch(err => {
      console.log('URL中的邀请码无效');
    });
  },

  onShow() {
    const { campaignId, campaign } = this.data;
    if (campaignId && campaign && campaign.title) {
      logBrowse('view', 'campaign', campaignId, campaign.title);
    }
  },

  formatImageUrl(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return `${BASE_URL}${url}`;
  },

  loadCampaignDetail(id) {
    wx.request({
      url: `${BASE_URL}/campaigns/${id}`,
      method: 'GET',
      success: (res) => {
        if (res.statusCode === 200 && res.data) {
          const campaign = res.data;
          const budget = parseFloat(campaign.budget) || 0;
          const price = budget;
          let originalPrice = 0;
          
          if (campaign.settings && campaign.settings.original_price) {
            originalPrice = parseFloat(campaign.settings.original_price) || 0;
          }
          
          let discount = 0;
          if (originalPrice > price && originalPrice > 0) {
            discount = Math.round((originalPrice - price) / originalPrice * 100);
          }

          // 处理轮播图
          let bannerImages = [];
          if (campaign.banner_images && campaign.banner_images.length > 0) {
            bannerImages = campaign.banner_images.map(img => this.formatImageUrl(img));
          } else if (campaign.cover_image) {
            bannerImages = [this.formatImageUrl(campaign.cover_image)];
          }

          // 处理详情图片
          const settings = campaign.settings || {};
          let detailImages = [];
          if (settings.detail_images && settings.detail_images.length > 0) {
            detailImages = settings.detail_images.map(img => this.formatImageUrl(img));
          }

          // 处理虚拟数据
          const statistics = campaign.statistics || {};
          const virtualViews = statistics.views || settings.virtual_views || 0;
          const virtualShares = statistics.payments || settings.virtual_shares || 0;
          const virtualRegistrations = statistics.registrations || settings.virtual_registrations || 0;
          const virtualPayments = statistics.payments || settings.virtual_shares || 0;

          this.setData({
            campaign: {
              ...campaign,
              price,
              original_price: originalPrice,
              priceStr: price.toFixed(2),
              originalPriceStr: originalPrice.toFixed(2),
              discount,
              cover_image: this.formatImageUrl(campaign.cover_image),
              merchant_name: campaign.merchant_name || '官方店铺',
              description: campaign.description || campaign.settings?.rules || ''
            },
            bannerImages,
            detailImages,
            virtualData: {
              views: this.formatNumber(virtualViews),
              shares: this.formatNumber(virtualShares),
              registrations: this.formatNumber(virtualRegistrations),
              payments: this.formatNumber(virtualPayments)
            }
          });

          // 生成虚拟标签
          this.generateVirtualTags(virtualViews, virtualPayments);
          
          // 生成滚动通知
          this.generateNoticeList();
        }
      },
      fail: (err) => {
        console.error('加载活动详情失败:', err);
        wx.showToast({ title: '加载失败', icon: 'none' });
      }
    });
  },

  onPullDownRefresh() {
    const { campaignId } = this.data;
    if (campaignId) {
      this.loadCampaignDetail(campaignId);
    }
    setTimeout(() => {
      wx.stopPullDownRefresh();
    }, 1000);
  },

  randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  formatNumber(num) {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + 'w';
    }
    return num.toString();
  },

  generateVirtualTags(views = 0, payments = 0) {
    const tags = [];
    if (views > 0) {
      tags.push(`${views}+人正在浏览此活动`);
    }
    if (payments > 0) {
      tags.push(`${payments}+人已购买`);
    }
    tags.push('品质保证 售后无忧');
    tags.push('限时特惠 错过不再有');
    tags.push('正品行货 假一赔十');
    
    this.setData({ virtualTagList: tags });
  },

  generateNoticeList() {
    const names = ['张**', '李**', '王**', '刘**', '陈**', '杨**', '赵**', '黄**'];
    const phones = ['138****8888', '156****6666', '177****9999', '135****5555', '186****3333', '158****7777', '189****2222', '182****4444'];
    const actions = ['报名成功', '支付成功', '浏览了此活动', '分享成功'];
    
    const notices = [];
    for (let i = 0; i < 6; i++) {
      const name = names[this.randomInt(0, names.length - 1)];
      const phone = phones[this.randomInt(0, phones.length - 1)];
      const action = actions[this.randomInt(0, actions.length - 1)];
      notices.push(`恭喜 ${name}${phone} ${action}`);
    }
    
    this.setData({ noticeList: notices });
  },

  onSwiperChange(e) {
    this.setData({ currentSwiperIndex: e.detail.current });
  },

  goHome() {
    wx.switchTab({ url: '/pages/admin_index/index' });
  },

  toggleCollect() {
    this.setData({ isCollected: !this.data.isCollected });
    wx.showToast({
      title: this.data.isCollected ? '已收藏' : '取消收藏',
      icon: 'success'
    });
  },

  contactService() {
    wx.showModal({
      title: '联系客服',
      content: '客服热线：400-888-8888\n工作时间：9:00-18:00',
      confirmText: '拨打热线',
      cancelText: '关闭',
      success: (res) => {
        if (res.confirm) {
          wx.makePhoneCall({
            phoneNumber: '4008888888',
            fail: () => {
              wx.showToast({ title: '拨打失败', icon: 'none' });
            }
          });
        }
      }
    });
  },

  joinActivity() {
    const { campaign, campaignId } = this.data;
    if (!campaignId) return;

    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo || !userInfo.id) {
      wx.showToast({ title: '请先登录', icon: 'none' });
      setTimeout(() => {
        wx.navigateTo({ url: '/pages/login/index' });
      }, 1500);
      return;
    }

    wx.showModal({
      title: '参加活动',
      content: `确定参加活动「${campaign.title}」吗？\n活动费用：¥${campaign.priceStr}`,
      confirmText: '确认支付',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.processPayment();
        }
      }
    });
  },

  processPayment() {
    const { campaign, campaignId, inviteCode, inviteCodeStatus } = this.data;
    const userInfo = wx.getStorageSync('userInfo');

    if (inviteCode && inviteCodeStatus !== 'valid') {
      wx.showToast({ title: '请输入有效的邀请码', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '创建订单...' });

    wx.request({
      url: `${BASE_URL}/orders/create`,
      method: 'POST',
      header: { 'Content-Type': 'application/json' },
      data: {
        campaign_id: campaignId,
        user_id: userInfo.id,
        amount: campaign.price,
        invite_code: inviteCodeStatus === 'valid' ? inviteCode : undefined
      },
      success: (createResult) => {
        if (createResult.statusCode === 200 || createResult.statusCode === 201) {
          const order = createResult.data;
          wx.hideLoading();

          if (campaign.price <= 0) {
            this.handleFreeOrder(order);
          } else {
            this.requestPayment(order);
          }
        } else {
          wx.hideLoading();
          wx.showToast({ title: createResult.data?.message || '创建订单失败', icon: 'none' });
        }
      },
      fail: (err) => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
        console.error('创建订单失败:', err);
      }
    });
  },

  handleFreeOrder(order) {
    wx.showLoading({ title: '处理中...' });
    
    wx.request({
      url: `${BASE_URL}/orders/pay/${order.order_no}`,
      method: 'POST',
      success: (result) => {
        wx.hideLoading();
        if (result.statusCode === 200) {
          wx.showModal({
            title: '参加成功',
            content: `您已成功参加活动「${this.data.campaign.title}」！\n可在"我的订单"中查看。`,
            showCancel: false,
            success: () => {
              wx.navigateTo({ url: '/pages/my_orders/index' });
            }
          });
        } else {
          wx.showToast({ title: result.data?.message || '处理失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      }
    });
  },

  requestPayment(order) {
    wx.showModal({
      title: '微信支付',
      content: `订单金额：¥${order.amount.toFixed(2)}\n订单号：${order.order_no}`,
      confirmText: '立即支付',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          this.simulatePayment(order);
        } else {
          wx.showToast({ title: '支付已取消', icon: 'none' });
        }
      }
    });
  },

  simulatePayment(order) {
    wx.showLoading({ title: '支付中...' });
    
    setTimeout(() => {
      wx.request({
        url: `${BASE_URL}/orders/pay/${order.order_no}`,
        method: 'POST',
        success: (result) => {
          wx.hideLoading();
          if (result.statusCode === 200) {
            wx.showModal({
              title: '支付成功',
              content: `恭喜您成功参加活动「${this.data.campaign.title}」！\n可在"我的订单"中查看。`,
              showCancel: false,
              success: () => {
                wx.navigateTo({ url: '/pages/my_orders/index' });
              }
            });
          } else {
            wx.showToast({ title: result.data?.message || '支付失败', icon: 'none' });
          }
        },
        fail: () => {
          wx.hideLoading();
          wx.showToast({ title: '网络错误', icon: 'none' });
        }
      });
    }, 1500);
  },

  shareToFriend() {
    const { inviterId, inviteCodeStatus } = this.data;
    if (inviteCodeStatus === 'valid' && inviterId) {
      api.recordShare(inviterId).catch(() => {});
    }
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline']
    });
  },

  onShareAppMessage() {
    const { campaign, inviteCode, inviteCodeStatus } = this.data;
    const code = inviteCodeStatus === 'valid' ? inviteCode : '';
    return {
      title: campaign.title || '活动详情',
      path: `/pages/campaign_detail/index?id=${this.data.campaignId}${code ? '&code=' + code : ''}`,
      imageUrl: campaign.cover_image || ''
    };
  },

  onShareTimeline() {
    const { campaign } = this.data;
    return {
      title: campaign.title || '活动详情',
      query: `id=${this.data.campaignId}`,
      imageUrl: campaign.cover_image || ''
    };
  },

  onInviteCodeInput(e) {
    const code = e.detail.value.toUpperCase();
    const { currentUserId } = this.data;
    this.setData({ inviteCode: code, inviterId: '' });
    
    if (code.length === 6) {
      validateInviteCode(code).then(res => {
        if (res.valid) {
          if (res.inviter_id === currentUserId) {
            this.setData({ 
              inviteCodeStatus: 'self',
              inviterName: '',
              inviterId: ''
            });
          } else {
            this.setData({ 
              inviteCodeStatus: 'valid',
              inviterName: res.inviter_name || '好友',
              inviterId: res.inviter_id || ''
            });
          }
        }
      }).catch(err => {
        this.setData({ 
          inviteCodeStatus: 'invalid',
          inviterName: '',
          inviterId: ''
        });
      });
    } else {
      this.setData({ 
        inviteCodeStatus: '',
        inviterName: '',
        inviterId: ''
      });
    }
  },

  simulatePayment(order) {
    wx.showLoading({ title: '支付中...' });
    
    setTimeout(() => {
      wx.request({
        url: `${BASE_URL}/orders/pay/${order.order_no}`,
        method: 'POST',
        header: { 'Content-Type': 'application/json' },
        data: { invite_code: this.data.inviteCode || undefined },
        success: (result) => {
          wx.hideLoading();
          if (result.statusCode === 200) {
            const rebateMsg = this.data.inviteCodeStatus === 'valid' ? '\n已使用邀请码，返现红包将发放到您的账户' : '';
            wx.showModal({
              title: '支付成功',
              content: `恭喜您成功参加活动「${this.data.campaign.title}」！${rebateMsg}\n可在"我的订单"中查看。`,
              showCancel: false,
              success: () => {
                wx.navigateTo({ url: '/pages/my_orders/index' });
              }
            });
          } else {
            wx.showToast({ title: result.data?.message || '支付失败', icon: 'none' });
          }
        },
        fail: () => {
          wx.hideLoading();
          wx.showToast({ title: '网络错误', icon: 'none' });
        }
      });
    }, 1500);
  }
});
