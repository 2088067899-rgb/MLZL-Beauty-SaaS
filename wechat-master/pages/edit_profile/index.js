// pages/edit_profile/index.js
const api = require('../../utils/api')

Page({
  data: {
    userId: '',
    username: '',
    nickname: '',
    phone: '',
    email: '',
    avatar: '',
    role: '',
    roleText: '',
    saving: false,
    showPasswordModal: false,
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
    changingPassword: false,
    hasPassword: false
  },

  onLoad() {
    this.loadUserInfo()
  },

  onShow() {
    this.loadUserInfo()
  },

  // 加载用户信息
  loadUserInfo() {
    try {
      const userInfo = wx.getStorageSync('userInfo') || {}
      this.setData({
        userId: userInfo.id || '',
        username: userInfo.username || '-',
        nickname: userInfo.nickname || '',
        phone: userInfo.phone || '',
        email: userInfo.email || '',
        avatar: userInfo.avatar || '',
        role: userInfo.role || 'operator',
        roleText: this.getRoleText(userInfo.role),
        hasPassword: userInfo.hasPassword || false
      })
    } catch (error) {
      console.error('加载用户信息失败:', error)
    }
  },

  // 获取角色文本
  getRoleText(role) {
    const map = {
      super_admin: '超级管理员',
      merchant: '商家',
      operator: '运营人员'
    }
    return map[role] || '普通用户'
  },

  // 选择头像
  chooseAvatar() {
    const that = this
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      sizeType: ['compressed'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        
        // 读取文件并转换为 base64
        wx.getFileSystemManager().readFile({
          filePath: tempFilePath,
          encoding: 'base64',
          success: (fileRes) => {
            const base64Avatar = 'data:image/jpeg;base64,' + fileRes.data
            that.setData({
              avatar: base64Avatar
            })
            wx.showToast({
              title: '头像已更新',
              icon: 'success',
              duration: 1500
            })
          },
          fail: () => {
            that.setData({
              avatar: tempFilePath
            })
            wx.showToast({
              title: '头像已更新',
              icon: 'success',
              duration: 1500
            })
          }
        })
      },
      fail: (err) => {
        console.error('选择头像失败:', err)
        wx.showToast({
          title: '选择头像失败',
          icon: 'none',
          duration: 2000
        })
      }
    })
  },

  // 昵称输入
  onNicknameInput(e) {
    this.setData({
      nickname: e.detail.value.trim()
    })
  },

  // 手机号输入
  onPhoneInput(e) {
    this.setData({
      phone: e.detail.value.trim()
    })
  },

  // 邮箱输入
  onEmailInput(e) {
    this.setData({
      email: e.detail.value.trim()
    })
  },

  // 验证表单
  validateForm() {
    const { nickname, phone, email } = this.data

    // 验证昵称
    if (!nickname) {
      wx.showToast({
        title: '请输入昵称',
        icon: 'none',
        duration: 2000
      })
      return false
    }

    if (nickname.length < 2 || nickname.length > 20) {
      wx.showToast({
        title: '昵称长度为2-20个字符',
        icon: 'none',
        duration: 2000
      })
      return false
    }

    // 验证手机号
    if (phone) {
      const phoneRegex = /^1[3-9]\d{9}$/
      if (!phoneRegex.test(phone)) {
        wx.showToast({
          title: '请输入正确的手机号',
          icon: 'none',
          duration: 2000
        })
        return false
      }
    }

    // 验证邮箱
    if (email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(email)) {
        wx.showToast({
          title: '请输入正确的邮箱',
          icon: 'none',
          duration: 2000
        })
        return false
      }
    }

    return true
  },

  // 保存修改
  handleSave() {
    if (this.data.saving) return
    if (!this.validateForm()) return

    this.setData({ saving: true })
    wx.showLoading({ title: '保存中...', mask: true })

    const { userId, nickname, phone, email, avatar } = this.data

    // 构建更新数据（包含头像）
    const updateData = {
      nickname,
      phone,
      email,
      avatar
    }

    // 调用后端API更新用户信息
    api.updateUserProfile(userId, updateData)
      .then((res) => {
        wx.hideLoading()
        
        // 更新本地存储的用户信息
        const userInfo = wx.getStorageSync('userInfo') || {}
        const newUserInfo = {
          ...userInfo,
          nickname,
          phone,
          email,
          avatar
        }
        wx.setStorageSync('userInfo', newUserInfo)

        // 更新全局数据
        const app = getApp()
        if (app && app.globalData) {
          app.globalData.userInfo = newUserInfo
        }

        this.setData({ saving: false })
        
        wx.showToast({
          title: '保存成功',
          icon: 'success',
          duration: 1500,
          success: () => {
            setTimeout(() => {
              wx.navigateBack()
            }, 1500)
          }
        })
      })
      .catch((err) => {
        wx.hideLoading()
        this.setData({ saving: false })
        
        wx.showToast({
          title: err.message || '保存失败',
          icon: 'none',
          duration: 2000
        })
      })
  },

  // 显示修改密码弹窗
  showPasswordModal() {
    this.setData({
      showPasswordModal: true,
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    })
  },

  // 隐藏修改密码弹窗
  hidePasswordModal() {
    this.setData({
      showPasswordModal: false,
      oldPassword: '',
      newPassword: '',
      confirmPassword: ''
    })
  },

  // 旧密码输入
  onOldPasswordInput(e) {
    this.setData({
      oldPassword: e.detail.value
    })
  },

  // 新密码输入
  onNewPasswordInput(e) {
    this.setData({
      newPassword: e.detail.value
    })
  },

  // 确认密码输入
  onConfirmPasswordInput(e) {
    this.setData({
      confirmPassword: e.detail.value
    })
  },

  // 验证密码表单
  validatePasswordForm() {
    const { hasPassword, oldPassword, newPassword, confirmPassword } = this.data

    if (hasPassword && !oldPassword) {
      wx.showToast({ title: '请输入旧密码', icon: 'none', duration: 2000 })
      return false
    }

    if (!newPassword) {
      wx.showToast({ title: '请输入新密码', icon: 'none', duration: 2000 })
      return false
    }

    if (newPassword.length < 6) {
      wx.showToast({ title: '新密码至少6位', icon: 'none', duration: 2000 })
      return false
    }

    if (newPassword !== confirmPassword) {
      wx.showToast({ title: '两次密码不一致', icon: 'none', duration: 2000 })
      return false
    }

    return true
  },

  // 提交修改密码
  handleChangePassword() {
    if (this.data.changingPassword) return
    if (!this.validatePasswordForm()) return

    this.setData({ changingPassword: true })
    wx.showLoading({ title: '保存中...', mask: true })

    const oldPassword = this.data.hasPassword ? this.data.oldPassword : ''
    
    api.changePassword(oldPassword, this.data.newPassword)
      .then((res) => {
        wx.hideLoading()
        this.setData({ changingPassword: false, hasPassword: true })
        
        const userInfo = wx.getStorageSync('userInfo') || {}
        userInfo.hasPassword = true
        wx.setStorageSync('userInfo', userInfo)
        
        wx.showToast({
          title: '密码设置成功',
          icon: 'success',
          duration: 2000
        })
        this.hidePasswordModal()
      })
      .catch((err) => {
        wx.hideLoading()
        this.setData({ changingPassword: false })
        wx.showToast({
          title: err.message || '设置失败',
          icon: 'none',
          duration: 2000
        })
      })
  }
})
