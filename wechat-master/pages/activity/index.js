const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    activityId: '',
    template: 'canvas',
    activityData: null,

    // 公告
    noticeText: '',
    noticeSpeed: 15,

    // 背景图
    topImage: '',
    bgImage: '',

    // 飘浮字幕
    subtitles: [],

    // 音乐
    hasMusic: false,
    musicUrl: '',
    audioPlaying: false,
    audioInited: false,

    // beauty 模板数据
    merchantName: '',
    merchantPhone: '',
    merchantAddress: '',
    startTime: '',
    endTime: '',
    price: 0,
    originalPrice: 0,
    discount: 0,
    serviceItems: [],
    statistics: { views: 0, registrations: 0, remaining: 0 },
    groupBuyTiers: [],
    showCountdown: false,
    countdown: { days: '00', hours: '00', minutes: '00', seconds: '00' },

    // 密码模态框
    showPasswordModal: false,
    password: '',
    errorMessage: '',
    loading: false,

    // 内部入口
    showInternalEntryBtn: false,
    internalToken: '',
    userRole: '',

    imageLoaded: false,
  },

  onLoad(options) {
    const activityId = options.id || options.activity_id || options.activityId;
    if (!activityId) {
      wx.showToast({ title: '参数错误', icon: 'none' });
      return;
    }
    this.setData({ activityId });
    this.loadActivity(activityId);
    this.checkInternalAuth(activityId);
  },

  onShow() {
    this.checkInternalAuth(this.data.activityId);
  },

  onUnload() {
    if (this._countdownTimer) {
      clearInterval(this._countdownTimer);
    }
    if (this.innerAudio) {
      this.innerAudio.destroy();
      this.innerAudio = null;
    }
  },

  // ========== 加载活动数据 ==========
  loadActivity(activityId) {
    wx.showLoading({ title: '加载中...' });
    wx.request({
      url: `${BASE_URL}/api/activity/${activityId}`,
      method: 'GET',
      success: (res) => {
        wx.hideLoading();
        if (res.statusCode === 200 && res.data.success) {
          const d = res.data.data;
          const isBeauty = d.template === 'beauty';

          const baseData = {
            activityData: d,
            template: d.template || 'canvas',
            noticeText: d.notice_text || '',
            noticeSpeed: d.notice_speed || 15,
            topImage: this.fmtImg(d.top_image),
            bgImage: this.fmtImg(d.bg_image),
            subtitles: (d.subtitles || []).map(s => ({
              ...s,
              color: s.color || '#FFFFFF',
              fontSize: s.fontSize || 28,
              speed: s.speed || 8,
              animation: s.animation || 'scroll',
            })),
            musicUrl: d.music_url || '',
            hasMusic: !!d.music_url,
            showInternalEntryBtn: d.internal_enabled,
          };

          if (isBeauty) {
            const startStr = d.start_time ? d.start_time.slice(0, 16).replace('T', ' ') : '';
            const endStr = d.end_time ? d.end_time.slice(0, 16).replace('T', ' ') : '';
            const price = Number(d.price) || 0;
            const originalPrice = Number(d.original_price) || 0;
            const discount = originalPrice > price && originalPrice > 0
              ? Math.round((originalPrice - price) / originalPrice * 100)
              : 0;

            this.setData({
              ...baseData,
              merchantName: d.merchant_name || '',
              merchantPhone: d.merchant_phone || '',
              merchantAddress: d.merchant_address || '',
              startTime: startStr,
              endTime: endStr,
              price,
              originalPrice,
              discount,
              serviceItems: d.service_items || [],
              statistics: d.statistics || { views: 0, registrations: 0, remaining: 0 },
              groupBuyTiers: d.group_buy_tiers || [],
              showCountdown: !!d.end_time,
            });

            if (d.end_time) {
              this.startCountdown(d.end_time);
            }
          } else {
            this.setData(baseData);
          }

          this.checkAudioAuth(activityId);
        } else {
          wx.showToast({ title: '活动加载失败', icon: 'none' });
        }
      },
      fail: () => {
        wx.hideLoading();
        wx.showToast({ title: '网络错误', icon: 'none' });
      },
    });
  },

  // ========== 倒计时 ==========
  startCountdown(endTime) {
    const tick = () => {
      const now = Date.now();
      const diff = Math.max(0, new Date(endTime).getTime() - now);
      if (diff <= 0) {
        this.setData({ showCountdown: false });
        if (this._countdownTimer) clearInterval(this._countdownTimer);
        return;
      }
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      this.setData({
        countdown: {
          days: String(d).padStart(2, '0'),
          hours: String(h).padStart(2, '0'),
          minutes: String(m).padStart(2, '0'),
          seconds: String(s).padStart(2, '0'),
        },
      });
    };
    tick();
    this._countdownTimer = setInterval(tick, 1000);
  },

  // ========== 背景音乐（核心难点） ==========
  checkAudioAuth(activityId) {
    const authed = wx.getStorageSync(`audio_authed_${activityId}`);
    if (authed) {
      this.initAudio(true);
    }
  },

  initAudio(autoPlay) {
    if (this.innerAudio) return;
    const innerAudio = wx.createInnerAudioContext();
    innerAudio.src = this.data.musicUrl;
    innerAudio.autoplay = autoPlay;
    innerAudio.loop = true;
    innerAudio.obeyMuteSwitch = false;

    innerAudio.onPlay(() => {
      this.setData({ audioPlaying: true, audioInited: true });
    });
    innerAudio.onPause(() => {
      this.setData({ audioPlaying: false });
    });
    innerAudio.onStop(() => {
      this.setData({ audioPlaying: false });
    });
    innerAudio.onError((e) => {
      console.error('音乐播放失败', e);
    });
    this.innerAudio = innerAudio;
  },

  toggleMusic() {
    if (!this.innerAudio) {
      this.initAudio(false);
    }
    if (this.data.audioPlaying) {
      this.innerAudio.pause();
    } else {
      this.innerAudio.play();
      wx.setStorageSync(`audio_authed_${this.data.activityId}`, true);
    }
  },

  // ========== 报名 ==========
  onRegister() {
    wx.showModal({
      title: '确认报名',
      content: `确定参加「${this.data.activityData?.title || ''}」吗？`,
      success: (res) => {
        if (!res.confirm) return;
        wx.showLoading({ title: '报名中...' });
        wx.request({
          url: `${BASE_URL}/api/activity/${this.data.activityId}/register`,
          method: 'POST',
          data: { user_id: '' },
          success: (res) => {
            wx.hideLoading();
            if (res.data.success) {
              const stats = { ...this.data.statistics };
              stats.registrations += 1;
              stats.remaining = Math.max(0, stats.remaining - 1);
              this.setData({ statistics: stats });
              wx.showToast({ title: '报名成功！', icon: 'success' });
            }
          },
          fail: () => {
            wx.hideLoading();
            wx.showToast({ title: '网络错误', icon: 'none' });
          },
        });
      },
    });
  },

  // ========== 分享 ==========
  onShare() {
    wx.showShareMenu({
      withShareTicket: true,
      menus: ['shareAppMessage', 'shareTimeline'],
    });
  },

  onShareAppMessage() {
    return {
      title: this.data.activityData?.title || '活动分享',
      path: `/pages/activity/index?id=${this.data.activityId}`,
      imageUrl: this.data.activityData?.cover_image || '',
    };
  },

  onShareTimeline() {
    return {
      title: this.data.activityData?.title || '活动分享',
      query: `id=${this.data.activityId}`,
      imageUrl: this.data.activityData?.cover_image || '',
    };
  },

  // ========== 拨打电话 ==========
  callPhone() {
    if (this.data.merchantPhone) {
      wx.makePhoneCall({ phoneNumber: this.data.merchantPhone });
    }
  },

  // ========== 下拉刷新 ==========
  onRefresh() {
    this.loadActivity(this.data.activityId);
    wx.stopPullDownRefresh();
  },

  // ========== 内部入口 ==========
  checkInternalAuth(activityId) {
    const token = wx.getStorageSync(`internal_token_${activityId}`);
    const role = wx.getStorageSync(`user_role_${activityId}`);
    if (token && role) {
      this.setData({ internalToken: token, userRole: role, showInternalEntryBtn: true });
    }
  },

  showPasswordModal() {
    this.setData({ showPasswordModal: true, password: '', errorMessage: '' });
  },

  hidePasswordModal() {
    this.setData({ showPasswordModal: false, password: '', errorMessage: '' });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value, errorMessage: '' });
  },

  submitPassword() {
    const { activityId, password } = this.data;
    if (!password) {
      this.setData({ errorMessage: '请输入密码' });
      return;
    }
    this.setData({ loading: true });
    wx.request({
      url: `${BASE_URL}/api/activity/${activityId}/internal/verify`,
      method: 'POST',
      data: { password },
      success: (res) => {
        this.setData({ loading: false });
        if (res.statusCode === 200 && res.data.success) {
          const { role, token } = res.data.data;
          wx.setStorageSync(`internal_token_${activityId}`, token);
          wx.setStorageSync(`user_role_${activityId}`, role);
          this.setData({
            showPasswordModal: false,
            showInternalEntryBtn: true,
            userRole: role,
            internalToken: token,
          });
          wx.showToast({ title: '验证成功', icon: 'success' });
        } else {
          this.setData({ errorMessage: '密码错误' });
        }
      },
      fail: () => {
        this.setData({ loading: false, errorMessage: '网络错误' });
      },
    });
  },

  // ========== 图片加载 ==========
  onImageLoad() {
    this.setData({ imageLoaded: true });
  },

  onImageError() {
    wx.showToast({ title: '图片加载失败', icon: 'none' });
  },

  // ========== 工具 ==========
  fmtImg(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    return `${BASE_URL}${url}`;
  },
});
