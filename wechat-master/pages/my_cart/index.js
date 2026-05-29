// pages/my_cart/index.js
const BASE_URL = require('../../utils/config').API_BASE_URL;

Page({
  data: {
    cartItems: [],
    allSelected: true,
    totalPrice: 0,
    totalPriceStr: '0.00',
    selectedCount: 0,
    isEdit: false
  },

  onLoad() {
    this.loadCart();
  },

  onShow() {
    this.loadCart();
  },

  loadCart() {
    const cart = wx.getStorageSync('cart') || [];
    const cartItems = cart.map(item => ({
      ...item,
      selected: true,
      price: Number(item.price) || 0,
      priceStr: (Number(item.price) || 0).toFixed(2)
    }));
    this.setData({ cartItems });
    this.calculateTotal();
  },

  calculateTotal() {
    const { cartItems } = this.data;
    let totalPrice = 0;
    let selectedCount = 0;

    cartItems.forEach(item => {
      if (item.selected) {
        totalPrice += item.price * item.quantity;
        selectedCount += item.quantity;
      }
    });

    const allSelected = cartItems.length > 0 && cartItems.every(item => item.selected);
    this.setData({
      totalPrice,
      totalPriceStr: totalPrice.toFixed(2),
      selectedCount,
      allSelected
    });
  },

  toggleEditMode() {
    this.setData({ isEdit: !this.data.isEdit });
  },

  toggleSelect(e) {
    const id = e.currentTarget.dataset.id;
    const { cartItems } = this.data;
    const item = cartItems.find(c => c.id === id);
    if (item) {
      item.selected = !item.selected;
      this.setData({ cartItems });
      this.calculateTotal();
    }
  },

  toggleSelectAll() {
    const { cartItems, allSelected } = this.data;
    cartItems.forEach(item => {
      item.selected = !allSelected;
    });
    this.setData({ cartItems });
    this.calculateTotal();
  },

  increaseQty(e) {
    const id = e.currentTarget.dataset.id;
    const { cartItems } = this.data;
    const item = cartItems.find(c => c.id === id);
    if (item) {
      item.quantity += 1;
      this.setData({ cartItems });
      this.saveCart();
      this.calculateTotal();
    }
  },

  decreaseQty(e) {
    const id = e.currentTarget.dataset.id;
    const { cartItems } = this.data;
    const item = cartItems.find(c => c.id === id);
    if (item && item.quantity > 1) {
      item.quantity -= 1;
      this.setData({ cartItems });
      this.saveCart();
      this.calculateTotal();
    }
  },

  removeItem(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '提示',
      content: '确定要删除该商品吗？',
      success: (res) => {
        if (res.confirm) {
          let { cartItems } = this.data;
          cartItems = cartItems.filter(c => c.id !== id);
          this.setData({ cartItems });
          this.saveCart();
          this.calculateTotal();
          wx.showToast({ title: '已删除', icon: 'success' });
        }
      }
    });
  },

  saveCart() {
    wx.setStorageSync('cart', this.data.cartItems);
  },

  goShop() {
    wx.navigateBack();
  },

  handleSettlement() {
    const { cartItems, totalPriceStr } = this.data;
    const selectedItems = cartItems.filter(item => item.selected);

    if (selectedItems.length === 0) {
      wx.showToast({ title: '请选择商品', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '确认支付',
      content: `共${selectedItems.length}件商品，合计¥${totalPriceStr}`,
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '支付中...' });
            const userInfo = wx.getStorageSync('userInfo');

            for (const item of selectedItems) {
              await new Promise((resolve, reject) => {
                wx.request({
                  url: `${BASE_URL}/admin/purchase-campaign/${item.id}`,
                  method: 'POST',
                  data: { user_id: userInfo.id },
                  success: (res) => {
                    if (res.statusCode === 200 || res.statusCode === 201) {
                      resolve(res.data);
                    } else {
                      reject(new Error(res.data?.message || '购买失败'));
                    }
                  },
                  fail: reject
                });
              });
            }

            wx.hideLoading();
            wx.showToast({ title: '购买成功', icon: 'success' });

            const remaining = cartItems.filter(item => !item.selected);
            wx.setStorageSync('cart', remaining);
            this.loadCart();
          } catch (err) {
            wx.hideLoading();
            console.error('购买失败:', err);
            wx.showToast({ title: err.message || '购买失败', icon: 'none' });
          }
        }
      }
    });
  }
});
