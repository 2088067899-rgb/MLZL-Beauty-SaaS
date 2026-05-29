Component({
  data: {
    selected: 0,
    color: "#999999",
    selectedColor: "#1890ff",
    list: [],
    list_staff: [{
      pagePath: "/pages/staff_index/index",
      iconPath: "/images/icon/index.png",
      selectedIconPath: "/images/icon/index-1.png",
      text: "首页"
    }, {
      pagePath: "/pages/staff_my/index",
      iconPath: "/images/icon/my.png",
      selectedIconPath: "/images/icon/my-1.png",
      text: "我的"
    }],
    list_admin: [{
      pagePath: "/pages/admin_index/index",
      iconPath: "/images/icon/index.png",
      selectedIconPath: "/images/icon/index-1.png",
      text: "首页"
    }, {
      pagePath: "/pages/admin_my/index",
      iconPath: "/images/icon/my.png",
      selectedIconPath: "/images/icon/my-1.png",
      text: "我的"
    }]
  },
  lifetimes: {
    attached() {
      this.initTabBar();
    },
    ready() {
      this.initTabBar();
    }
  },
  methods: {
    initTabBar() {
      const userInfo = wx.getStorageSync('userInfo');
      const type = wx.getStorageSync('type');
      const role = userInfo?.role;
      
      let list = this.data.list_staff;
      
      if (type === 'admin' || role === 'admin' || role === 'super_admin') {
        list = this.data.list_admin;
      }
      
      const currentPages = getCurrentPages();
      let currentPath = '/pages/staff_index/index';
      if (currentPages.length > 0) {
        currentPath = '/' + currentPages[currentPages.length - 1].route;
      }
      
      const index = list.findIndex(item => item.pagePath === currentPath);
      
      this.setData({ 
        list: list,
        selected: index >= 0 ? index : 0
      });
    },
    switchTab(e) {
      const dataset = e.currentTarget.dataset;
      const path = dataset.path;
      const index = dataset.index;
      const isStaffTab = path.includes('/staff_');
      
      this.setData({ selected: index });
      
      if (isStaffTab) {
        wx.reLaunch({ url: path });
      } else {
        wx.switchTab({ url: path });
      }
    }
  }
})
