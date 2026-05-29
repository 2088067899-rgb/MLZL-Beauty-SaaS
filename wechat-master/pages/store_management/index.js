const api = require('../../utils/api');

Page({
  data: {
    stores: [],
    loading: true,
    userRole: '',
    showCreate: false,
    createForm: {
      name: '',
      phone: '',
      address: '',
      description: '',
    },
    editStoreId: '',
    editForm: {
      name: '',
      phone: '',
      address: '',
      description: '',
    },
    showEdit: false,
    showAssign: false,
    assignStoreId: '',
    assignUserId: '',
    assignStoreName: '',
    storeUsers: [],
    showUsers: false,
    currentStoreName: '',
    storeStats: null,
    showStats: false,
    statsStoreName: '',
    userList: [],
    showUserList: false,
  },

  onLoad() {
    const userInfo = wx.getStorageSync('userInfo');
    const role = userInfo ? userInfo.role : '';
    this.setData({ userRole: role });

    if (role === 'super_admin') {
      this.loadStores();
    } else {
      this.loadMyStore();
    }
  },

  onShow() {
    if (this.data.userRole === 'super_admin') {
      this.loadStores();
    }
  },

  loadStores() {
    this.setData({ loading: true });
    api.getTenantList()
      .then(res => {
        const stores = Array.isArray(res) ? res : (res.data || []);
        this.setData({ stores, loading: false });
      })
      .catch(err => {
        console.error('获取租户列表失败:', err);
        this.setData({ loading: false });
      });
  },

  loadMyStore() {
    this.setData({ loading: true });
    api.getTenantList()
      .then(res => {
        const stores = Array.isArray(res) ? res : (res.data || []);
        this.setData({ stores, loading: false });
      })
      .catch(err => {
        console.error('获取租户失败:', err);
        this.setData({ loading: false });
      });
  },

  // 切换查看租户
  onSwitchStore(e) {
    const storeId = e.currentTarget.dataset.id;
    const storeName = e.currentTarget.dataset.name;
    api.switchTenant(storeId, storeName);
    wx.showToast({ title: '已切换到: ' + storeName, icon: 'success', duration: 2000 });
    this.loadStores();
  },

  // 清除切换
  onClearSwitch() {
    api.clearSwitchTenant();
    wx.showToast({ title: '已恢复为默认租户', icon: 'success', duration: 2000 });
    this.loadStores();
  },

  // 查看店铺统计
  onViewStats(e) {
    const storeId = e.currentTarget.dataset.id;
    const storeName = e.currentTarget.dataset.name;
    this.setData({ showStats: true, statsStoreName: storeName, storeStats: null });
    api.getTenantStatistics(storeId)
      .then(res => {
        this.setData({ storeStats: res });
      })
      .catch(err => {
        console.error('获取统计失败:', err);
      });
  },

  hideStats() {
    this.setData({ showStats: false });
  },

  // 查看店铺用户
  onViewUsers(e) {
    const storeId = e.currentTarget.dataset.id;
    const storeName = e.currentTarget.dataset.name;
    this.setData({ showUsers: true, currentStoreName: storeName, storeUsers: [] });
    api.getTenantUsers(storeId)
      .then(res => {
        this.setData({ storeUsers: Array.isArray(res) ? res : [] });
      })
      .catch(err => {
        console.error('获取用户失败:', err);
      });
  },

  hideUsers() {
    this.setData({ showUsers: false });
  },

  // 打开创建表单
  onShowCreate() {
    this.setData({
      showCreate: true,
      createForm: { name: '', phone: '', address: '', description: '' }
    });
  },

  hideCreate() {
    this.setData({ showCreate: false });
  },

  onCreateNameInput(e) {
    this.setData({ 'createForm.name': e.detail.value.trim() });
  },
  onCreatePhoneInput(e) {
    this.setData({ 'createForm.phone': e.detail.value.trim() });
  },
  onCreateAddressInput(e) {
    this.setData({ 'createForm.address': e.detail.value.trim() });
  },
  onCreateDescInput(e) {
    this.setData({ 'createForm.description': e.detail.value.trim() });
  },

  onConfirmCreate() {
    const { name, phone, address, description } = this.data.createForm;
    if (!name) {
      wx.showToast({ title: '请输入店铺名称', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '创建中...' });
    api.createTenant({ name, phone, address, description })
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: '店铺创建成功', icon: 'success' });
        this.setData({ showCreate: false });
        this.loadStores();
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: err.message || '创建失败', icon: 'none' });
      });
  },

  // 打开编辑表单
  onShowEdit(e) {
    const storeId = e.currentTarget.dataset.id;
    const store = this.data.stores.find(s => s.id === storeId);
    if (!store) return;

    this.setData({
      showEdit: true,
      editStoreId: storeId,
      editForm: {
        name: store.name || '',
        phone: store.phone || '',
        address: store.address || '',
        description: store.description || '',
      }
    });
  },

  hideEdit() {
    this.setData({ showEdit: false });
  },

  onEditNameInput(e) {
    this.setData({ 'editForm.name': e.detail.value.trim() });
  },
  onEditPhoneInput(e) {
    this.setData({ 'editForm.phone': e.detail.value.trim() });
  },
  onEditAddressInput(e) {
    this.setData({ 'editForm.address': e.detail.value.trim() });
  },
  onEditDescInput(e) {
    this.setData({ 'editForm.description': e.detail.value.trim() });
  },

  onConfirmEdit() {
    const { name, phone, address, description } = this.data.editForm;
    if (!name) {
      wx.showToast({ title: '请输入店铺名称', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '更新中...' });
    api.updateTenant(this.data.editStoreId, { name, phone, address, description })
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: '店铺更新成功', icon: 'success' });
        this.setData({ showEdit: false });
        this.loadStores();
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: err.message || '更新失败', icon: 'none' });
      });
  },

  // 停用店铺
  onDeleteStore(e) {
    const storeId = e.currentTarget.dataset.id;
    const storeName = e.currentTarget.dataset.name;

    wx.showModal({
      title: '确认停用',
      content: `确定要停用店铺"${storeName}"吗？`,
      success: (res) => {
        if (res.confirm) {
          api.deleteTenant(storeId)
            .then(() => {
              wx.showToast({ title: '已停用', icon: 'success' });
              this.loadStores();
            })
            .catch(err => {
              wx.showToast({ title: err.message || '操作失败', icon: 'none' });
            });
        }
      }
    });
  },

  // 分配用户到店铺
  onShowAssign(e) {
    const storeId = e.currentTarget.dataset.id;
    const storeName = e.currentTarget.dataset.name;
    this.setData({
      showAssign: true,
      assignStoreId: storeId,
      assignStoreName: storeName,
      assignUserId: '',
    });
  },

  hideAssign() {
    this.setData({ showAssign: false });
  },

  onAssignUserIdInput(e) {
    this.setData({ assignUserId: e.detail.value.trim() });
  },

  onConfirmAssign() {
    const { assignStoreId, assignUserId } = this.data;
    if (!assignUserId) {
      wx.showToast({ title: '请输入用户ID', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '分配中...' });
    api.assignUserToTenant(assignStoreId, assignUserId)
      .then(() => {
        wx.hideLoading();
        wx.showToast({ title: '分配成功', icon: 'success' });
        this.setData({ showAssign: false });
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: err.message || '分配失败', icon: 'none' });
      });
  },

  onPullDownRefresh() {
    this.loadStores().then(() => {
      wx.stopPullDownRefresh();
    });
  },
});
