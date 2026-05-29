// pages/login/login.js
const app = getApp();
const api = require('../../utils/api');

Page({
  /**
   * 页面的初始数据
   */
  data: {
    // 登录类型
    loginType: 'account', // account-账号登录, wechat-微信登录, phone-手机登录
    
    // 账号登录表单
    username: '',
    password: '',
    
    // 手机登录表单
    loginPhone: '',
    loginCode: '',
    loginCodeSent: false,
    loginCountdown: 0,
    
    // 注册表单
    showRegister: false,
    registerNickname: '',
    registerPhone: '',
    registerPassword: '',
    registerCode: '',
    codeSent: false,
    countdown: 0,
    
    // 状态数据
    isLoading: false,
    isSubmitting: false,
    loginError: '',
    
    // 显示控制
    showPassword: false,
    showAgreement: false,
    showPrivacy: false,
    agreementChecked: true,
    rememberMe: false,
    
    // 验证码
    loginAttempts: 0,
    showCaptcha: false,
    captcha: '',
    inputCaptcha: '',
    
    // 表单验证状态
    isValid: {
      username: false,
      password: false
    },

    // 微信绑定
    showWechatBind: false,
    bindOpenid: '',
    bindUsername: '',
    bindPassword: '',
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad: function(options) {
    console.log('登录页面加载');
    
    // 设置页面标题
    wx.setNavigationBarTitle({
      title: '登录'
    });
    
    // 加载保存的账号
    this.loadSavedAccount();
    
    // 处理页面参数
    if (options && options.needLogin === 'true') {
      wx.showToast({
        title: '请先登录',
        icon: 'none',
        duration: 2000
      });
    }
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow: function() {
    console.log('登录页面显示');
    
    // 刷新验证码
    if (this.data.showCaptcha) {
      this.refreshCaptcha();
    }
    
    // 检查自动登录
    this.checkAutoLogin();
  },

  /**
   * 加载保存的账号
   */
  loadSavedAccount: function() {
    try {
      const savedAccount = wx.getStorageSync('savedAccount');
      if (savedAccount) {
        console.log('加载保存的账号:', savedAccount);
        this.setData({
          username: savedAccount.username || '',
          password: savedAccount.password || '',
          rememberMe: savedAccount.rememberMe || false
        });
      }
    } catch (error) {
      console.error('加载保存的账号失败:', error);
    }
  },

  /**
   * 检查自动登录
   */
  checkAutoLogin: function() {
    try {
      const savedAccount = wx.getStorageSync('savedAccount');
      if (savedAccount && savedAccount.autoLogin) {
        console.log('检测到自动登录设置，尝试自动登录');
        this.attemptAutoLogin();
      }
    } catch (error) {
      console.error('检查自动登录失败:', error);
    }
  },

  /**
   * 尝试自动登录
   */
  attemptAutoLogin: function() {
    const that = this;
    const { username, password } = this.data;
    
    if (!username || !password) {
      return;
    }
    
    console.log('尝试自动登录:', username);
    that.setData({ isLoading: true });
    
    // 模拟延迟
    setTimeout(() => {
      that.setData({ isLoading: false });
      that.performLogin(username, password);
    }, 1000);
  },

  /**
   * 切换登录类型
   */
  switchLoginType: function(e) {
    const type = e.currentTarget.dataset.type;
    
    if (this.data.loginType === type) {
      return;
    }
    
    console.log('切换登录类型:', type);
    this.setData({
      loginType: type,
      loginError: '',
      showCaptcha: false,
      showRegister: false
    });
  },

  /**
   * 用户名输入处理
   */
  onUsernameInput: function(e) {
    const username = e.detail.value.trim();
    const isValid = this.validateUsername(username);
    
    this.setData({
      username: username,
      loginError: '',
      'isValid.username': isValid
    });
  },

  /**
   * 密码输入处理
   */
  onPasswordInput: function(e) {
    const password = e.detail.value;
    const isValid = this.validatePassword(password);
    
    this.setData({
      password: password,
      loginError: '',
      'isValid.password': isValid
    });
  },

  /**
   * 验证码输入处理
   */
  onCaptchaInput: function(e) {
    this.setData({
      inputCaptcha: e.detail.value.trim()
    });
  },

  /**
   * 用户名验证
   */
  validateUsername: function(username) {
    if (!username) return false;
    
    // 用户名：4-20位字母数字下划线
    const usernameRegex = /^[a-zA-Z0-9_]{4,20}$/;
    // 手机号
    const phoneRegex = /^1[3-9]\d{9}$/;
    // 邮箱
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    return usernameRegex.test(username) || 
           phoneRegex.test(username) || 
           emailRegex.test(username);
  },

  /**
   * 密码验证
   */
  validatePassword: function(password) {
    return password && password.length >= 6;
  },

  /**
   * 切换显示密码
   */
  toggleShowPassword: function() {
    this.setData({
      showPassword: !this.data.showPassword
    });
  },

  /**
   * 切换协议同意状态
   */
  toggleAgreement: function() {
    this.setData({
      agreementChecked: !this.data.agreementChecked
    });
  },

  /**
   * 切换记住密码状态
   */
  toggleRememberMe: function() {
    this.setData({
      rememberMe: !this.data.rememberMe
    });
  },

  /**
   * 显示用户协议
   */
  showAgreement: function() {
    this.setData({ showAgreement: true });
  },

  /**
   * 隐藏用户协议
   */
  hideAgreement: function() {
    this.setData({ showAgreement: false });
  },

  /**
   * 显示隐私协议
   */
  showPrivacy: function() {
    this.setData({ showPrivacy: true });
  },

  /**
   * 隐藏隐私协议
   */
  hidePrivacy: function() {
    this.setData({ showPrivacy: false });
  },

  /**
   * 账号密码登录
   */
  handleAccountLogin: function() {
    if (this.data.isSubmitting) {
      return;
    }
    
    if (!this.validateAccountForm()) {
      return;
    }
    
    this.setData({ isSubmitting: true });
    
    // 显示加载
    wx.showLoading({
      title: '登录中...',
      mask: true
    });
    
    // 调用登录API
    this.performLogin(this.data.username, this.data.password);
  },

  /**
   * 验证账号登录表单
   */
  validateAccountForm: function() {
    const { username, password, inputCaptcha, captcha, showCaptcha, agreementChecked } = this.data;
    
    let isValid = true;
    let errorMessage = '';
    
    // 验证协议
    if (!agreementChecked) {
      errorMessage = '请先同意用户协议';
      isValid = false;
    }
    
    // 验证用户名
    if (!username) {
      errorMessage = '请输入用户名或手机号';
      isValid = false;
    } else if (!this.validateUsername(username)) {
      errorMessage = '用户名格式不正确';
      isValid = false;
    }
    
    // 验证密码
    if (!password) {
      errorMessage = '请输入密码';
      isValid = false;
    } else if (!this.validatePassword(password)) {
      errorMessage = '密码长度至少6位';
      isValid = false;
    }
    
    // 验证验证码
    if (showCaptcha) {
      if (!inputCaptcha) {
        errorMessage = '请输入验证码';
        isValid = false;
      } else if (inputCaptcha.toLowerCase() !== captcha.toLowerCase()) {
        errorMessage = '验证码错误';
        isValid = false;
      }
    }
    
    if (!isValid) {
      this.setData({ loginError: errorMessage });
      wx.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 2000
      });
    }
    
    return isValid;
  },

  /**
   * 执行登录（调用后端API）
   */
  performLogin: function(username, password) {
    const that = this;
    
    api.login(username, password)
      .then(user => {
        wx.hideLoading();
        that.handleLoginSuccess(user, username);
      })
      .catch(err => {
        wx.hideLoading();
        that.handleLoginFailure(err.message || '登录失败', 500);
      });
  },

  /**
   * 微信一键登录（员工）
   */
  handleWechatLogin: function() {
    if (this.data.isSubmitting) return;
    
    this.setData({ isSubmitting: true });
    wx.showLoading({ title: '登录中...', mask: true });

    wx.login({
      success: (loginRes) => {
        if (loginRes.code) {
          this.processWechatLogin(loginRes.code);
        } else {
          wx.hideLoading();
          this.setData({ isSubmitting: false });
          wx.showToast({ title: '微信登录失败', icon: 'none', duration: 2000 });
        }
      },
      fail: () => {
        wx.hideLoading();
        this.setData({ isSubmitting: false });
        wx.showToast({ title: '微信登录失败', icon: 'none', duration: 2000 });
      }
    });
  },

  processWechatLogin: function(code) {
    const that = this;
    
    api.wechatLogin(code)
      .then(res => {
        wx.hideLoading();
        
        // 已绑定 -> 直接登录
        if (res.access_token) {
          wx.setStorageSync('token', res.access_token);
          const user = res.user;
          if (user.tenant_id) {
            wx.setStorageSync('tenantId', user.tenant_id);
            wx.setStorageSync('tenantName', user.merchant_name || '');
          }
          this.handleLoginSuccess(user, user.username);
          return;
        }
        
        // 未绑定 -> 弹出绑定表单
        this.setData({
          isSubmitting: false,
          showWechatBind: true,
          bindOpenid: res.openid,
          bindUsername: '',
          bindPassword: '',
        });
      })
      .catch(err => {
        wx.hideLoading();
        this.setData({ isSubmitting: false });
        wx.showToast({ title: err.message || '微信登录失败', icon: 'none' });
      });
  },

  // ── 微信绑定表单输入 ──
  onBindUsernameInput(e) {
    this.setData({ bindUsername: e.detail.value.trim() });
  },
  onBindPasswordInput(e) {
    this.setData({ bindPassword: e.detail.value });
  },

  // ── 确认绑定 ──
  handleWechatBind() {
    const { bindUsername, bindPassword, bindOpenid } = this.data;
    if (!bindUsername || !bindPassword) {
      wx.showToast({ title: '请完整输入账号和密码', icon: 'none' });
      return;
    }

    wx.showLoading({ title: '绑定中...', mask: true });
    api.bindWechat(bindUsername, bindPassword, bindOpenid)
      .then(res => {
        wx.hideLoading();
        if (res.access_token) {
          wx.setStorageSync('token', res.access_token);
        }
        const user = res.user;
        if (user.tenant_id) {
          wx.setStorageSync('tenantId', user.tenant_id);
          wx.setStorageSync('tenantName', user.merchant_name || '');
        }
        this.setData({ showWechatBind: false });
        this.handleLoginSuccess(user, bindUsername);
      })
      .catch(err => {
        wx.hideLoading();
        wx.showToast({ title: err.message || '绑定失败', icon: 'none' });
      });
  },

  hideWechatBind() {
    this.setData({ showWechatBind: false });
  },

  /**
   * 处理登录成功
   */
  handleLoginSuccess: function(userInfo, username) {
    console.log('登录成功:', userInfo);
    
    const fullUserInfo = {
      ...userInfo,
      isLoggedIn: true,
      loginTime: Date.now()
    };
    
      // 保存店铺信息
      if (userInfo.store_id) {
        wx.setStorageSync('storeId', userInfo.store_id);
        wx.setStorageSync('storeName', userInfo.store_name || '');
      }
      
      // 保存用户信息
      this.saveUserInfo(fullUserInfo, username);
      
      // 根据角色存储用户类型供 custom-tab-bar 使用
      const role = userInfo.role || 'staff';
      if (role === 'admin' || role === 'super_admin') {
        wx.setStorageSync('type', 'admin');
      } else {
        wx.setStorageSync('type', 'staff');
      }
    
    // 重置登录状态
    this.resetLoginState();
    
    // 显示成功提示
    wx.showToast({
      title: '登录成功',
      icon: 'success',
      duration: 1500,
      success: () => {
        setTimeout(() => {
          this.navigateByRole(role);
        }, 1500);
      }
    });
  },

  /**
   * 保存用户信息
   */
  saveUserInfo: function(userInfo, username) {
    try {
      // 清除之前的数据
      wx.removeStorageSync('cart');
      
      // 保存用户信息
      wx.setStorageSync('userInfo', userInfo);
      
      // 保存店铺信息
      if (userInfo.store_id) {
        wx.setStorageSync('storeId', userInfo.store_id);
        wx.setStorageSync('storeName', userInfo.store_name || '');
      }
      
      // 保存记住的账号信息（独立于协议勾选）
      if (this.data.rememberMe) {
        wx.setStorageSync('savedAccount', {
          username: username,
          password: this.data.password,
          rememberMe: true,
          autoLogin: false
        });
      } else {
        wx.removeStorageSync('savedAccount');
      }
      
      // 保存到全局数据
      const app = getApp();
      if (app) {
        app.globalData.userInfo = userInfo;
        app.globalData.isLoggedIn = true;
        app.globalData.storeId = userInfo.store_id || '';
        app.globalData.storeName = userInfo.store_name || '';
        console.log('用户信息已保存到全局数据:', app.globalData.userInfo);
      }
    } catch (error) {
      console.error('保存用户信息失败:', error);
    }
  },

  /**
   * 处理登录失败
   */
  handleLoginFailure: function(message, errorCode) {
    console.log('登录失败:', message, errorCode);
    
    // 增加登录尝试次数
    const newAttempts = this.data.loginAttempts + 1;
    let showCaptcha = this.data.showCaptcha;
    
    // 如果尝试次数达到3次，显示验证码
    if (newAttempts >= 3 && !showCaptcha) {
      showCaptcha = true;
      this.refreshCaptcha();
    }
    
    this.setData({
      loginAttempts: newAttempts,
      showCaptcha: showCaptcha,
      isSubmitting: false,
      loginError: message
    });
    
    // 显示错误提示
    wx.showToast({
      title: message,
      icon: 'none',
      duration: 2000
    });
  },

  /**
   * 重置登录状态
   */
  resetLoginState: function() {
    this.setData({
      loginAttempts: 0,
      showCaptcha: false,
      isSubmitting: false,
      loginError: ''
    });
  },

  /**
   * 根据用户角色跳转到不同页面
   */
  navigateByRole: function(role) {
    console.log('开始根据用户角色跳转，角色为:', role);
    
    let targetUrl = '/pages/admin_index/index';
    
    if (role === 'staff') {
      targetUrl = '/pages/staff_index/index';
    }
    
    console.log(`目标跳转路径: ${targetUrl}`);
    
    wx.reLaunch({
      url: targetUrl,
      success: (res) => {
        console.log(`成功跳转到 ${targetUrl}`, res);
      },
      fail: (err) => {
        console.error(`跳转失败:`, err);
      }
    });
  },

  /**
   * 生成验证码
   */
  generateCaptcha: function() {
    // 生成4位随机验证码（排除容易混淆的字符）
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
    let captcha = '';  
    for (let i = 0; i < 4; i++) {
      captcha += chars.charAt(Math.floor(Math.random() * chars.length));
    } 
    return captcha;
  },

  /**
   * 刷新验证码
   */
  refreshCaptcha: function() {
    const captcha = this.generateCaptcha();
    this.setData({ 
      captcha: captcha,
      inputCaptcha: ''
    });
  },

  /**
   * 点击验证码刷新
   */
  onCaptchaTap: function() {
    this.refreshCaptcha();
  },

  /**
   * 跳转到忘记密码
   */
  navigateToForgotPassword: function() {
    wx.showModal({
      title: '忘记密码',
      content: '忘记密码功能\n\n请联系管理员重置密码',
      showCancel: false,
      confirmText: '知道了',
      success: (res) => {
        if (res.confirm) {
          console.log('用户了解了忘记密码流程');
        }
      }
    });
  },

  /**
   * 显示注册页面
   */
  navigateToRegister: function() {
    this.setData({
      showRegister: true,
      registerNickname: '',
      registerPhone: '',
      registerPassword: '',
      registerCode: '',
      codeSent: false,
      countdown: 0,
      loginError: ''
    });
  },

  /**
   * 隐藏注册页面
   */
  hideRegister: function() {
    this.setData({
      showRegister: false,
      loginError: ''
    });
  },

  /**
   * 手机号输入
   */
  onLoginPhoneInput: function(e) {
    this.setData({
      loginPhone: e.detail.value.trim()
    });
  },

  /**
   * 登录验证码输入
   */
  onLoginCodeInput: function(e) {
    this.setData({
      loginCode: e.detail.value.trim()
    });
  },

  /**
   * 获取登录验证码
   */
  getLoginVerificationCode: function() {
    const { loginPhone, loginCountdown } = this.data;
    
    if (loginCountdown > 0) {
      return;
    }
    
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(loginPhone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    api.sendLoginCode(loginPhone)
      .then((res) => {
        this.setData({
          loginCodeSent: true,
          loginCountdown: 60
        });
        
        wx.showToast({
          title: '验证码已发送，请查看后端终端',
          icon: 'none',
          duration: 3000
        });
        
        this.startLoginCountdown();
      })
      .catch(err => {
        wx.showToast({
          title: '发送失败，请重试',
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 登录倒计时
   */
  startLoginCountdown: function() {
    const that = this;
    const timer = setInterval(() => {
      if (that.data.loginCountdown <= 0) {
        clearInterval(timer);
        return;
      }
      that.setData({
        loginCountdown: that.data.loginCountdown - 1
      });
    }, 1000);
  },

  /**
   * 验证手机登录表单
   */
  validatePhoneLoginForm: function() {
    const { loginPhone, loginCode, agreementChecked } = this.data;
    
    if (!agreementChecked) {
      wx.showToast({ title: '请先同意用户协议', icon: 'none', duration: 2000 });
      return false;
    }
    
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!loginPhone) {
      wx.showToast({ title: '请输入手机号', icon: 'none', duration: 2000 });
      return false;
    }
    if (!phoneRegex.test(loginPhone)) {
      wx.showToast({ title: '请输入正确的手机号', icon: 'none', duration: 2000 });
      return false;
    }
    
    if (!loginCode) {
      wx.showToast({ title: '请输入验证码', icon: 'none', duration: 2000 });
      return false;
    }
    
    return true;
  },

  /**
   * 手机号登录
   */
  handlePhoneLogin: function() {
    if (this.data.isSubmitting) {
      return;
    }
    
    if (!this.validatePhoneLoginForm()) {
      return;
    }
    
    this.setData({ isSubmitting: true });
    
    wx.showLoading({
      title: '登录中...',
      mask: true
    });
    
    api.phoneLogin(this.data.loginPhone, this.data.loginCode)
      .then(res => {
        wx.hideLoading();
        const userData = res.user || res;
        if (res.access_token) {
          wx.setStorageSync('token', res.access_token);
        }
        if (userData.hasPassword === undefined) {
          userData.hasPassword = false;
        }
        this.handleLoginSuccess(userData, this.data.loginPhone);
      })
      .catch(err => {
        wx.hideLoading();
        this.setData({ isSubmitting: false });
        wx.showToast({
          title: err.message || '登录失败',
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 注册昵称输入
   */
  onRegisterNicknameInput: function(e) {
    this.setData({
      registerNickname: e.detail.value.trim()
    });
  },

  /**
   * 注册手机号输入
   */
  onRegisterPhoneInput: function(e) {
    this.setData({
      registerPhone: e.detail.value.trim()
    });
  },

  /**
   * 注册密码输入
   */
  onRegisterPasswordInput: function(e) {
    this.setData({
      registerPassword: e.detail.value
    });
  },

  /**
   * 注册验证码输入
   */
  onRegisterCodeInput: function(e) {
    this.setData({
      registerCode: e.detail.value.trim()
    });
  },

  /**
   * 获取验证码
   */
  getVerificationCode: function() {
    const { registerPhone, countdown } = this.data;
    
    if (countdown > 0) {
      return;
    }
    
    // 验证手机号
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!phoneRegex.test(registerPhone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none',
        duration: 2000
      });
      return;
    }
    
    // 调用API发送验证码（在终端显示）
    api.generateVerificationCode(registerPhone)
      .then(() => {
        this.setData({
          codeSent: true,
          countdown: 60
        });
        
        wx.showToast({
          title: '验证码已发送，请查看后端终端',
          icon: 'none',
          duration: 3000
        });
        
        // 开始倒计时
        this.startCountdown();
      })
      .catch(err => {
        wx.showToast({
          title: '发送失败，请重试',
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 开始倒计时
   */
  startCountdown: function() {
    const that = this;
    const timer = setInterval(() => {
      if (that.data.countdown <= 0) {
        clearInterval(timer);
        return;
      }
      that.setData({
        countdown: that.data.countdown - 1
      });
    }, 1000);
  },

  /**
   * 验证注册表单
   */
  validateRegisterForm: function() {
    const { registerNickname, registerPhone, registerPassword, registerCode, codeSent, agreementChecked } = this.data;
    
    let isValid = true;
    let errorMessage = '';
    
    // 验证协议
    if (!agreementChecked) {
      errorMessage = '请先同意用户协议';
      isValid = false;
    }
    
    // 验证昵称
    if (!registerNickname) {
      errorMessage = '请输入昵称';
      isValid = false;
    } else if (registerNickname.length < 2 || registerNickname.length > 20) {
      errorMessage = '昵称长度为2-20个字符';
      isValid = false;
    }
    
    // 验证手机号
    const phoneRegex = /^1[3-9]\d{9}$/;
    if (!registerPhone) {
      errorMessage = '请输入手机号';
      isValid = false;
    } else if (!phoneRegex.test(registerPhone)) {
      errorMessage = '请输入正确的手机号';
      isValid = false;
    }
    
    // 验证密码
    if (!registerPassword) {
      errorMessage = '请输入密码';
      isValid = false;
    } else if (registerPassword.length < 6) {
      errorMessage = '密码长度至少6位';
      isValid = false;
    }
    
    // 验证验证码
    if (!codeSent) {
      errorMessage = '请先获取验证码';
      isValid = false;
    } else if (!registerCode) {
      errorMessage = '请输入验证码';
      isValid = false;
    }
    
    if (!isValid) {
      this.setData({ loginError: errorMessage });
      wx.showToast({
        title: errorMessage,
        icon: 'none',
        duration: 2000
      });
    }
    
    return isValid;
  },

  /**
   * 处理注册
   */
  handleRegister: function() {
    if (this.data.isSubmitting) {
      return;
    }
    
    if (!this.validateRegisterForm()) {
      return;
    }
    
    this.setData({ isSubmitting: true });
    
    wx.showLoading({
      title: '注册中...',
      mask: true
    });
    
    const { registerNickname, registerPhone, registerPassword, registerCode } = this.data;
    
    // 调用注册API
    api.register(registerNickname, registerPhone, registerPassword, registerCode)
      .then(user => {
        wx.hideLoading();
        
        wx.showToast({
          title: '注册成功',
          icon: 'success',
          duration: 1500,
          success: () => {
            // 注册成功后自动登录
            setTimeout(() => {
              this.setData({
                showRegister: false,
                username: registerPhone,
                password: registerPassword,
                isSubmitting: false
              });
              
              // 执行登录
              this.performLogin(registerPhone, registerPassword);
            }, 1500);
          }
        });
      })
      .catch(err => {
        wx.hideLoading();
        this.setData({
          isSubmitting: false,
          loginError: err.message || '注册失败'
        });
        
        wx.showToast({
          title: err.message || '注册失败',
          icon: 'none',
          duration: 2000
        });
      });
  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage: function() {
    return {
      title: '优智创美容',
      path: '/pages/login/index',
      imageUrl: '/images/share.png'
    };
  },

  /**
   * 页面下拉刷新
   */
  onPullDownRefresh: function() {
    console.log('页面下拉刷新');
    
    // 刷新验证码
    if (this.data.showCaptcha) {
      this.refreshCaptcha();
    }
    
    // 重置表单错误
    this.setData({ loginError: '' });
    
    // 停止下拉刷新
    setTimeout(() => {
      wx.stopPullDownRefresh();
      wx.showToast({
        title: '已刷新',
        icon: 'success'
      });
    }, 500);
  },

  /**
   * 页面上拉触底
   */
  onReachBottom: function() {
    console.log('页面上拉触底');
  }
});