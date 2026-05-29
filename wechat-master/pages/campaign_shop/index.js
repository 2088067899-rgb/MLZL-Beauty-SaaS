// pages/campaign_shop/index.js
const api = require('../../utils/api');
const config = require('../../utils/config');

Page({
  data: {
    campaigns: [],
    cartCount: 0,
    loading: false
  },

  onLoad() {
    this.loadData();
    this.loadCartCount();
  },

  onShow() {
    this.loadCartCount();
    this.loadData();
  },

  formatImageUrl(url) {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url;
    }
    return config.API_BASE_URL + url;
  },

  loadData() {
    this.setData({ loading: true });

    return api.getActiveCampaigns()
      .then(res => {
        console.log('活动数据:', res);
        const campaigns = (res || []).map(item => {
          const budget = parseFloat(item.budget) || 0;
          let discount = 0;
          let price = budget;
          let originalPrice = 0;
          
          if (item.settings && item.settings.original_price) {
            originalPrice = parseFloat(item.settings.original_price) || 0;
            if (originalPrice > price && originalPrice > 0) {
              discount = Math.round((originalPrice - price) / originalPrice * 100);
            }
          }

          return {
            id: item.id,
            title: item.title || '未命名活动',
            description: item.description || '',
            cover_image: this.formatImageUrl(item.cover_image),
            price: price,
            original_price: originalPrice,
            priceStr: price.toFixed(2),
            originalPriceStr: originalPrice.toFixed(2),
            discount: discount,
            stock: item.settings?.stock || 0,
            sold_count: item.statistics?.payments || 0,
            status: item.status || 'draft',
            merchant_name: item.merchant_name || '',
            start_time: item.start_time,
            end_time: item.end_time
          };
        });

        this.setData({ campaigns, loading: false });
        return campaigns;
      })
      .catch(err => {
        console.error('加载失败:', err);
        this.setData({ loading: false });
        wx.showToast({ title: '加载失败', icon: 'none' });
      });
  },

  loadCartCount() {
    const cart = wx.getStorageSync('cart') || [];
    this.setData({ cartCount: cart.length });
  },

  addToCart(e) {
    const index = e.currentTarget.dataset.index;
    const item = this.data.campaigns[index];

    if (!item) {
      wx.showToast({ title: '添加失败', icon: 'none' });
      return;
    }

    let cart = wx.getStorageSync('cart') || [];

    const existingIndex = cart.findIndex(c => c.id === item.id);
    if (existingIndex >= 0) {
      cart[existingIndex].quantity += 1;
    } else {
      cart.push({
        id: item.id,
        title: item.title,
        price: item.price,
        cover_image: item.cover_image,
        quantity: 1
      });
    }

    wx.setStorageSync('cart', cart);
    this.setData({ cartCount: cart.length });
    wx.showToast({ title: '已加入购物车', icon: 'success' });
  },

  goToCart() {
    wx.navigateTo({ url: '/pages/my_cart/index' });
  },

  viewDetail(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/campaign_detail/index?id=${id}` });
  },

  onPullDownRefresh() {
    this.loadData().then(() => {
      wx.stopPullDownRefresh();
    }).catch(() => {
      wx.stopPullDownRefresh();
    });
  }
});
