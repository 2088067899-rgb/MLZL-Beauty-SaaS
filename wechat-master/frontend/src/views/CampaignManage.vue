<template>
  <div class="campaign-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <div>
        <h2>活动列表</h2>
        <p>管理您的营销活动，监控活动效果</p>
      </div>
      <div class="header-actions">
        <a-button type="primary" size="large" @click="showCreateModal">
          <template #icon><PlusOutlined /></template>
          添加活动
        </a-button>
        <a-button danger size="large" :disabled="selectedRowKeys.length === 0" @click="handleBatchDelete">
          批量删除
        </a-button>
      </div>
    </div>

    <!-- 搜索筛选 -->
    <a-card class="search-card">
      <a-form layout="inline">
        <a-form-item label="活动名称">
          <a-input v-model:value="searchForm.title" placeholder="请输入活动名称" allow-clear style="width: 200px" />
        </a-form-item>
        <a-form-item label="收款商户">
          <a-select v-model:value="searchForm.merchant_id" placeholder="全部" allow-clear style="width: 150px">
            <a-select-option value="">全部</a-select-option>
            <a-select-option value="1">双美拓客</a-select-option>
            <a-select-option value="2">瑞颜阁</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="活动状态">
          <a-select v-model:value="searchForm.status" placeholder="全部" allow-clear style="width: 120px">
            <a-select-option value="">全部</a-select-option>
            <a-select-option value="draft">未开始</a-select-option>
            <a-select-option value="active">进行中</a-select-option>
            <a-select-option value="paused">已暂停</a-select-option>
            <a-select-option value="ended">已结束</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch">搜索</a-button>
            <a-button @click="handleReset">重置</a-button>
            <a-button @click="handleExport">导出</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 活动表格 -->
    <div class="table-wrapper">
      <a-card class="table-card">
        <a-table :columns="columns" :data-source="tableData" :pagination="pagination" :loading="loading" :row-selection="rowSelection" row-key="id" :scroll="{ x: 1400 }" @change="handleTableChange">
        <!-- 首图 -->
        <template #coverImage="{ record }">
          <div class="cover-image" @click="handlePreview(record)">
            <img v-if="record.cover_image" :src="record.cover_image" alt="封面" />
            <div v-else class="cover-placeholder">
              <PictureOutlined />
            </div>
          </div>
        </template>

        <!-- 活动状态（编号+开关） -->
        <template #status="{ record }">
          <div class="status-cell">
            <div class="campaign-id">编号：{{ record.campaign_id }}</div>
            <a-switch 
              :checked="record.status === 'active'" 
              checked-children="激活" 
              un-checked-children="禁用"
              size="small"
              @click="handleToggleStatus(record)" 
            />
          </div>
        </template>

        <!-- 活动信息 -->
        <template #info="{ record }">
          <div class="info-cell">
            <div class="campaign-title">{{ record.title }}</div>
            <div class="register-link">
              <a-tooltip title="点击复制注册链接">
                <a @click.stop="handleCopyLink(record)">注册：点击复制</a>
              </a-tooltip>
            </div>
            <div class="merchant-name">收款商户：{{ record.merchant_name }}</div>
          </div>
        </template>

        <!-- 活动时间 -->
        <template #time="{ record }">
          <div class="time-cell">
            <div>开始：{{ formatDateTime(record.start_time) }}</div>
            <div>结束：{{ formatDateTime(record.end_time) }}</div>
            <div class="time-status">状态：{{ record.status === 'ended' ? '已结束' : '进行中' }}</div>
          </div>
        </template>

        <!-- 基本数据 -->
        <template #basicData="{ record }">
          <div class="data-row">
            <span>浏览 {{ record.views }}</span>
            <span>参与 {{ record.participates }}</span>
            <span>报名 {{ record.registrations }}</span>
            <span>支付 {{ record.payments }}</span>
            <span>线下 {{ record.offline }}</span>
          </div>
        </template>

        <!-- 结算数据 -->
        <template #settleData="{ record }">
          <div class="data-row">
            <span>收款 {{ record.revenue?.toFixed(2) || '0.00' }}</span>
            <span>手续费 {{ record.fee?.toFixed(2) || '0.00' }}</span>
            <span>佣金 {{ record.commission || 0 }}</span>
            <span>红包 {{ record.redPacket || 0 }}</span>
            <span>提现 {{ record.withdraw || 0 }}</span>
            <span>余额 {{ record.balance?.toFixed(2) || '0.00' }}</span>
          </div>
        </template>

        <!-- 其他功能 -->
        <template #otherFunc="{ record }">
          <div class="other-func-cell">
            <div class="func-row">
              <a-button type="link" size="small">分销</a-button>
              <a-button type="link" size="small">拼团</a-button>
            </div>
            <div class="func-row">
              <a-button type="link" size="small">核销</a-button>
            </div>
          </div>
        </template>

        <!-- 解冻时间 -->
        <template #unfreezeTime="{ record }">
          <div class="unfreeze-time">未结算</div>
        </template>

        <!-- 操作 -->
        <template #action="{ record }">
          <div class="action-cell">
            <a-button size="small" @click="handleEditPoster(record)">编辑海报</a-button>
            <a-button size="small" type="primary" @click="handleEdit(record)">编辑活动</a-button>
            <a-button size="small" danger @click="handleUnfreeze(record)">解冻</a-button>
          </div>
        </template>
      </a-table>
      </a-card>
    </div>

    <!-- 创建/编辑活动弹窗 -->
    <a-modal v-model:open="modalVisible" :title="isEdit ? '编辑活动' : '添加活动'" width="1000px" :confirm-loading="modalLoading" @ok="handleSubmit" @cancel="modalVisible = false">
      <a-form :model="form" layout="vertical" ref="formRef">
        <!-- 基础信息 -->
        <a-divider>基础信息</a-divider>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="收款商户" name="merchant_id">
              <a-select v-model:value="form.merchant_id" placeholder="必选，支付方式创建之后不能修改">
                <a-select-option value="双美拓客1718143771">双美拓客1718143771</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="活动名称" name="title">
              <a-input v-model:value="form.title" placeholder="请输入活动名称" />
            </a-form-item>
          </a-col>
          <a-col :span="4">
            <a-form-item label="活动价格" name="btn1_amount">
              <a-input-number v-model:value="form.btn1_amount" :min="0" :precision="2" style="width: 100%" addon-after="元" placeholder="价格" />
            </a-form-item>
          </a-col>
          <a-col :span="4">
            <a-form-item label="原价" name="original_price">
              <a-input-number v-model:value="form.original_price" :min="0" :precision="2" style="width: 100%" addon-after="元" placeholder="原价" />
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 时间设置 -->
        <a-divider>时间设置</a-divider>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="开始时间" name="start_time">
              <a-date-picker v-model:value="form.start_time" style="width: 100%" show-time />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="结束时间" name="end_time">
              <a-date-picker v-model:value="form.end_time" style="width: 100%" show-time />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="核销结束时间" name="verify_end_time">
              <a-date-picker v-model:value="form.verify_end_time" style="width: 100%" show-time />
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 轮播图设置 -->
        <a-divider>轮播图设置</a-divider>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="轮播展示模式" name="image_type">
              <a-radio-group v-model:value="form.image_type">
                <a-radio value="single">单张首图</a-radio>
                <a-radio value="carousel">多张轮播</a-radio>
              </a-radio-group>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="轮播图高度" name="carousel_height">
              <a-input-number v-model:value="form.carousel_height" :min="0" style="width: 100%" addon-after="px" />
            </a-form-item>
          </a-col>
        </a-row>
        
        <!-- 封面/轮播图上传区域 -->
        <a-row :gutter="16">
          <a-col :span="24">
            <a-form-item :label="form.image_type === 'single' ? '活动封面图片' : '活动封面与轮播图片'">
              <div class="banner-upload-section">
                <div class="upload-tip">
                  <span v-if="form.image_type === 'single'">建议尺寸：750 x 400 像素，支持 JPG、PNG 格式</span>
                  <span v-else>
                    <span style="color: #ff4d4f;">*</span> 第一张图片将自动设为活动封面；建议尺寸：750 x 400 像素，支持 JPG、PNG 格式
                  </span>
                </div>
                
                <!-- 单张模式：封面图 -->
                <div v-if="form.image_type === 'single'" class="cover-upload-area">
                  <div v-if="form.cover_image" class="cover-preview-large">
                    <img :src="form.cover_image" alt="封面" />
                    <div class="cover-overlay-actions">
                      <a-button type="primary" size="small" @click="handlePreviewCoverImage">预览</a-button>
                      <a-button type="primary" size="small" @click="openCropperModal('cover')">裁剪</a-button>
                      <a-button type="primary" danger size="small" @click="form.cover_image = ''">删除</a-button>
                    </div>
                  </div>
                  <div v-else class="upload-trigger-large" @click="triggerCoverUpload">
                    <PlusOutlined />
                    <div>上传封面图片</div>
                    <div class="upload-hint">点击上传并裁剪</div>
                  </div>
                  <input 
                    ref="coverInputRef" 
                    type="file" 
                    accept="image/*" 
                    style="display: none" 
                    @change="handleCoverFileSelect"
                  />
                </div>
                
                <!-- 多张模式：轮播图上传 -->
                <div v-else class="carousel-upload-area">
                  <!-- 已上传的轮播图列表 -->
                  <div class="banner-image-list">
                    <div class="banner-image-item" v-for="(img, index) in form.banner_images" :key="index">
                      <div class="banner-image-wrapper" :class="{ 'is-cover': index === 0 }">
                        <img :src="img" alt="轮播图" @click="handlePreviewBannerImage(img)" />
                        <div class="banner-image-overlay">
                          <span class="banner-image-index">{{ index + 1 }}</span>
                        </div>
                        <div v-if="index === 0" class="cover-badge">封面</div>
                      </div>
                      <div class="banner-image-actions">
                        <a-button type="link" size="small" @click="openCropperModal('banner', index)">裁剪</a-button>
                        <a-button type="link" size="small" @click="moveBannerImage(index, -1)" :disabled="index === 0">↑</a-button>
                        <a-button type="link" size="small" @click="moveBannerImage(index, 1)" :disabled="index === form.banner_images.length - 1">↓</a-button>
                        <a-button type="link" size="small" danger @click="removeBannerImage(index)">删除</a-button>
                      </div>
                    </div>
                    
                    <!-- 上传按钮 -->
                    <div class="upload-trigger-small" @click="triggerBannerUpload">
                      <PlusOutlined />
                      <div>添加图片</div>
                    </div>
                  </div>
                  <input 
                    ref="bannerInputRef" 
                    type="file" 
                    accept="image/*" 
                    style="display: none" 
                    multiple
                    @change="handleBannerFileSelect"
                  />
                </div>
              </div>
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 虚拟数据 -->
        <a-divider>虚拟数据</a-divider>
        <a-row :gutter="16">
          <a-col :span="6">
            <a-form-item label="虚拟浏览量" name="virtual_views">
              <a-input-number v-model:value="form.virtual_views" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="虚拟参与量" name="virtual_participates">
              <a-input-number v-model:value="form.virtual_participates" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="虚拟分享量" name="virtual_shares">
              <a-input-number v-model:value="form.virtual_shares" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item label="虚拟报名量" name="virtual_registrations">
              <a-input-number v-model:value="form.virtual_registrations" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 商家信息 -->
        <a-divider>商家信息</a-divider>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="商家名称" name="shop_name">
              <a-input v-model:value="form.shop_name" placeholder="请输入商家名称" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="商家电话" name="shop_phone">
              <a-input v-model:value="form.shop_phone" placeholder="请输入商家电话" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="商家地址" name="shop_address">
              <a-input v-model:value="form.shop_address" placeholder="请输入商家地址" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="活动描述" name="description">
              <a-input v-model:value="form.description" placeholder="请输入活动描述" />
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 活动商品详情图 -->
        <a-divider>活动商品详情图</a-divider>
        <a-form-item label="商品详情图片">
          <div class="detail-images-upload">
            <div class="upload-tip">上传商品详情图片（建议宽度750px，按上传顺序展示）</div>
            
            <!-- 已上传的详情图列表 -->
            <div class="detail-image-list" v-if="form.detail_images && form.detail_images.length > 0">
              <div class="detail-image-item" v-for="(img, index) in form.detail_images" :key="index">
                <div class="detail-image-wrapper">
                  <img :src="img" alt="详情图" @click="handlePreviewDetailImage(img)" />
                  <div class="detail-image-overlay">
                    <span class="detail-image-index">{{ index + 1 }}</span>
                  </div>
                </div>
                <div class="detail-image-actions">
                  <a-button type="link" size="small" @click="moveDetailImage(index, -1)" :disabled="index === 0">↑</a-button>
                  <a-button type="link" size="small" @click="moveDetailImage(index, 1)" :disabled="index === form.detail_images.length - 1">↓</a-button>
                  <a-button type="link" size="small" danger @click="removeDetailImage(index)">删除</a-button>
                </div>
              </div>
            </div>
            
            <!-- 上传按钮 -->
            <a-upload
              :before-upload="handleDetailImageUpload"
              :show-upload-list="false"
              accept="image/*"
              multiple
            >
              <div class="detail-upload-trigger">
                <PlusOutlined />
                <div>添加详情图</div>
              </div>
            </a-upload>
          </div>
        </a-form-item>

        <!-- 通用活动页配置 -->
        <a-divider>通用活动页配置</a-divider>
        <a-form-item label="活动页模板">
          <a-radio-group v-model:value="form.activity_template">
            <a-radio value="none">不启用</a-radio>
            <a-radio value="canvas">画布模式（背景图+飘浮字幕）</a-radio>
            <a-radio value="beauty">美业详情模式（结构化页面）</a-radio>
          </a-radio-group>
        </a-form-item>

        <template v-if="form.activity_template !== 'none'">
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="背景图（canvas模式）">
                <a-upload :before-upload="handleActivityBgUpload" :show-upload-list="false">
                  <img v-if="form.bg_image" :src="form.bg_image" style="max-width:180px;max-height:100px;border-radius:6px;" />
                  <a-button v-else size="small">+ 上传</a-button>
                </a-upload>
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="顶部弯弧图（canvas模式）">
                <a-upload :before-upload="handleActivityTopUpload" :show-upload-list="false">
                  <img v-if="form.top_image" :src="form.top_image" style="max-width:180px;max-height:100px;border-radius:6px;" />
                  <a-button v-else size="small">+ 上传</a-button>
                </a-upload>
              </a-form-item>
            </a-col>
          </a-row>

          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="背景音乐 URL">
                <a-input v-model:value="form.music_url" placeholder="https://..." />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="原价（用于计算折扣）">
                <a-input-number v-model:value="form.original_price_activity" :min="0" style="width:100%" addon-after="元" />
              </a-form-item>
            </a-col>
          </a-row>

          <a-row :gutter="16">
            <a-col :span="16">
              <a-form-item label="顶部公告文字">
                <a-input v-model:value="form.notice_text" placeholder="🎉 欢迎参加活动！" />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="公告速度(秒)">
                <a-input-number v-model:value="form.notice_speed" :min="5" :max="60" style="width:100%" />
              </a-form-item>
            </a-col>
          </a-row>

          <a-divider style="font-size:14px;">飘浮字幕配置（canvas模式）</a-divider>
          <div v-for="(sub, idx) in form.subtitles" :key="idx" style="border:1px solid #e8e8e8;padding:12px;margin-bottom:8px;border-radius:6px;">
            <a-row :gutter="8">
              <a-col :span="7"><a-input v-model:value="sub.text" placeholder="字幕文字" size="small" /></a-col>
              <a-col :span="4"><a-input v-model:value="sub.color" placeholder="#FFFFFF" size="small" /></a-col>
              <a-col :span="4">
                <a-select v-model:value="sub.animation" size="small" style="width:100%">
                  <a-select-option value="scroll">滚动</a-select-option>
                  <a-select-option value="fade">淡入</a-select-option>
                  <a-select-option value="float">漂浮</a-select-option>
                </a-select>
              </a-col>
              <a-col :span="3"><a-input-number v-model:value="sub.speed" :min="3" :max="30" size="small" style="width:100%" />秒</a-col>
              <a-col :span="3"><a-input-number v-model:value="sub.fontSize" :min="20" :max="60" size="small" style="width:100%" />rpx</a-col>
              <a-col :span="2"><a-button type="link" danger size="small" @click="removeSubtitle(idx)">删除</a-button></a-col>
            </a-row>
          </div>
          <a-button type="dashed" block size="small" @click="addSubtitle" style="margin-bottom:16px;">+ 添加字幕</a-button>

          <!-- beauty 模板独有配置 -->
          <template v-if="form.activity_template === 'beauty'">
            <a-divider style="font-size:14px;">服务项目列表（beauty模式）</a-divider>
            <div v-for="(item, idx) in form.service_items" :key="'svc'+idx" style="border:1px solid #e8e8e8;padding:10px;margin-bottom:8px;border-radius:6px;">
              <a-row :gutter="8">
                <a-col :span="8"><a-input v-model:value="item.name" placeholder="项目名称" size="small" /></a-col>
                <a-col :span="5"><a-input v-model:value="item.price" placeholder="价格" size="small" /></a-col>
                <a-col :span="5"><a-input v-model:value="item.duration" placeholder="时长" size="small" /></a-col>
                <a-col :span="4"><a-button type="link" danger size="small" @click="removeServiceItem(idx)">删除</a-button></a-col>
              </a-row>
            </div>
            <a-button type="dashed" block size="small" @click="addServiceItem" style="margin-bottom:16px;">+ 添加服务项目</a-button>

            <a-divider style="font-size:14px;">拼团阶梯配置（beauty模式）</a-divider>
            <div v-for="(tier, idx) in form.group_buy_tiers" :key="'tier'+idx" style="border:1px solid #e8e8e8;padding:10px;margin-bottom:8px;border-radius:6px;">
              <a-row :gutter="8">
                <a-col :span="8"><a-input-number v-model:value="tier.invite_count" :min="1" size="small" style="width:100%" />人</a-col>
                <a-col :span="10"><a-input v-model:value="tier.reward" placeholder="奖励描述" size="small" /></a-col>
                <a-col :span="4"><a-button type="link" danger size="small" @click="removeGroupBuyTier(idx)">删除</a-button></a-col>
              </a-row>
            </div>
            <a-button type="dashed" block size="small" @click="addGroupBuyTier">+ 添加阶梯</a-button>
          </template>

          <a-divider style="font-size:14px;">内部访问配置</a-divider>
          <a-form-item label="启用内部入口">
            <a-switch v-model:checked="form.internal_enabled" />
          </a-form-item>
          <template v-if="form.internal_enabled">
            <a-row :gutter="16">
              <a-col :span="12">
                <a-form-item label="员工密码">
                  <a-input-password v-model:value="form.internal_staff_password" placeholder="可选" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item label="老板密码">
                  <a-input-password v-model:value="form.internal_boss_password" placeholder="可选" />
                </a-form-item>
              </a-col>
            </a-row>
          </template>
        </template>
      </a-form>
    </a-modal>

    <!-- 批量删除弹窗 -->
    <a-modal v-model:open="batchModalVisible" title="批量删除" width="600px">
      <p>已选择 {{ selectedRowKeys.length }} 项数据</p>
      <a-divider>可修改的数据</a-divider>
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="活动状态">
              <a-select placeholder="请选择">
                <a-select-option value="draft">未开始</a-select-option>
                <a-select-option value="active">进行中</a-select-option>
                <a-select-option value="paused">已暂停</a-select-option>
                <a-select-option value="ended">已结束</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="收款商户">
              <a-select placeholder="请选择">
                <a-select-option value="双美拓客1718143771">双美拓客</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="batchModalVisible = false">取消</a-button>
          <a-button type="primary" danger @click="confirmBatchDelete">确认删除</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 图片预览/上传弹窗 -->
    <a-modal v-model:open="previewVisible" title="活动封面" :footer="null">
      <div class="preview-container">
        <img v-if="previewImage" :src="previewImage" alt="预览" class="preview-image" />
        <a-empty v-else description="暂无封面" />
      </div>
      <a-divider />
      <a-upload :before-upload="handleUpload" :show-upload-list="false">
        <a-button icon="Upload">上传封面</a-button>
      </a-upload>
    </a-modal>

    <!-- 详情图预览弹窗 -->
    <a-modal v-model:open="previewDetailImageVisible" title="详情图预览" :footer="null" width="800px">
      <div class="preview-container">
        <img v-if="previewDetailImageUrl" :src="previewDetailImageUrl" alt="详情图预览" class="preview-image" />
        <a-empty v-else description="暂无图片" />
      </div>
    </a-modal>

    <!-- 轮播图预览弹窗 -->
    <a-modal v-model:open="previewBannerImageVisible" title="轮播图预览" :footer="null" width="800px">
      <div class="preview-container">
        <img v-if="previewBannerImageUrl" :src="previewBannerImageUrl" alt="轮播图预览" class="preview-image" />
        <a-empty v-else description="暂无图片" />
      </div>
    </a-modal>

    <!-- 编辑海报弹窗 -->
    <a-modal v-model:open="posterVisible" title="编辑海报" width="900px" :footer="null">
      <div v-if="currentRecord" class="poster-editor">
        <div class="poster-preview">
          <img v-if="posterUrl || currentRecord.poster_url" :src="posterUrl || currentRecord.poster_url" alt="海报预览" />
          <div v-else class="poster-placeholder">
            <PictureOutlined style="font-size: 48px; color: #d9d9d9;" />
            <p>暂无海报</p>
          </div>
        </div>
        <a-divider />
        <div class="poster-info">
          <a-descriptions :column="1" bordered size="small">
            <a-descriptions-item label="活动名称">{{ currentRecord.title }}</a-descriptions-item>
            <a-descriptions-item label="活动编号">{{ currentRecord.campaign_id }}</a-descriptions-item>
            <a-descriptions-item label="收款商户">{{ currentRecord.merchant_name }}</a-descriptions-item>
            <a-descriptions-item label="活动时间">{{ formatDateTime(currentRecord.start_time) }} ~ {{ formatDateTime(currentRecord.end_time) }}</a-descriptions-item>
          </a-descriptions>
        </div>
        <a-divider />
        <div class="poster-upload">
          <p>上传新海报：</p>
          <a-upload :before-upload="handlePosterUpload" :show-upload-list="false" list-type="picture">
            <a-button icon="Upload">选择图片</a-button>
          </a-upload>
          <p class="upload-tip">支持 JPG、PNG 格式，建议尺寸 750x1334 像素</p>
        </div>
      </div>
    </a-modal>

    <!-- 图片裁剪弹窗 -->
    <a-modal
      v-model:open="cropperVisible"
      title="裁剪图片"
      width="950px"
      :footer="null"
      @cancel="closeCropperModal"
    >
      <div class="cropper-modal-content">
        <div class="cropper-left">
          <div 
            class="cropper-main-area" 
            ref="cropperWrapRef"
            @mousedown="startImageDrag"
            @mousemove="doDrag"
            @mouseup="endDrag"
            @mouseleave="endDrag"
          >
            <img 
              v-if="cropperImageSrc" 
              :src="cropperImageSrc" 
              ref="cropperImgRef"
              @load="onCropperImageLoad"
              class="cropper-source-image"
              :style="cropperImageStyle"
              draggable="false"
            />
            <div 
              v-if="cropperSelection"
              class="cropper-crop-box"
              :style="cropperSelectionStyle"
            >
              <div class="crop-line vertical" style="left: 33.33%"></div>
              <div class="crop-line vertical" style="left: 66.66%"></div>
              <div class="crop-line horizontal" style="top: 33.33%"></div>
              <div class="crop-line horizontal" style="top: 66.66%"></div>
              <div class="resize-handle top-left" @mousedown.stop="startSelectionDrag('tl', $event)"></div>
              <div class="resize-handle top-right" @mousedown.stop="startSelectionDrag('tr', $event)"></div>
              <div class="resize-handle bottom-left" @mousedown.stop="startSelectionDrag('bl', $event)"></div>
              <div class="resize-handle bottom-right" @mousedown.stop="startSelectionDrag('br', $event)"></div>
            </div>
          </div>
          <div class="cropper-toolbar">
            <a-space>
              <a-button size="small" @click="rotateImage(-90)">↺ 旋转</a-button>
              <a-button size="small" @click="zoomImage(0.1)">🔍+ 放大</a-button>
              <a-button size="small" @click="zoomImage(-0.1)">🔍- 缩小</a-button>
              <a-button size="small" @click="resetCropper">⟳ 重置</a-button>
            </a-space>
          </div>
        </div>
        <div class="cropper-right">
          <div class="preview-section">
            <div class="preview-title">预览效果</div>
            <div class="preview-box">
              <canvas ref="cropperCanvasRef"></canvas>
            </div>
            <div class="preview-size">{{ cropperOutputWidth }} × {{ cropperOutputHeight }} px</div>
          </div>
          <a-divider />
          <div class="size-section">
            <div class="section-title">输出尺寸</div>
            <div class="size-inputs">
              <a-input-number v-model:value="cropperOutputWidth" :min="100" :max="2000" size="small" style="width: 100%;" />
              <span class="size-separator">×</span>
              <a-input-number v-model:value="cropperOutputHeight" :min="100" :max="2000" size="small" style="width: 100%;" />
              <span class="size-unit">px</span>
            </div>
            <div class="size-presets">
              <a-tag @click="setCropperSize(750, 400)" style="cursor: pointer;">750×400</a-tag>
              <a-tag @click="setCropperSize(750, 350)" style="cursor: pointer;">750×350</a-tag>
              <a-tag @click="setCropperSize(750, 300)" style="cursor: pointer;">750×300</a-tag>
              <a-tag @click="setCropperSize(375, 200)" style="cursor: pointer;">375×200</a-tag>
              <a-tag @click="setCropperSize(414, 896)" style="cursor: pointer;">414×896</a-tag>
            </div>
          </div>
          <a-divider />
          <div class="action-section">
            <a-button @click="closeCropperModal" style="width: 45%;">取消</a-button>
            <a-button type="primary" :loading="cropperUploading" @click="uploadCroppedImage" style="width: 45%;">确认上传</a-button>
          </div>
        </div>
      </div>
    </a-modal>

    <!-- 数据统计弹窗 -->
    <a-modal v-model:open="statsModalVisible" title="数据统计" width="800px" :footer="null">
      <div v-if="currentRecord">
        <a-descriptions title="活动信息" bordered :column="2">
          <a-descriptions-item label="活动名称">{{ currentRecord.title }}</a-descriptions-item>
          <a-descriptions-item label="活动状态">
            <a-tag :color="getStatusColor(currentRecord.status)">{{ getStatusText(currentRecord.status) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="浏览量">{{ currentRecord.views }}</a-descriptions-item>
          <a-descriptions-item label="参与人数">{{ currentRecord.participates }}</a-descriptions-item>
          <a-descriptions-item label="报名人数">{{ currentRecord.registrations }}</a-descriptions-item>
          <a-descriptions-item label="支付人数">{{ currentRecord.payments }}</a-descriptions-item>
          <a-descriptions-item label="收款金额">{{ currentRecord.revenue?.toFixed(2) || '0.00' }}</a-descriptions-item>
          <a-descriptions-item label="余额">{{ currentRecord.balance?.toFixed(2) || '0.00' }}</a-descriptions-item>
        </a-descriptions>
        <a-divider>数据趋势</a-divider>
        <div style="height: 300px; display: flex; align-items: center; justify-content: center; background: #fafafa; border-radius: 8px;">
          <a-empty description="图表功能开发中..." />
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { message, Modal } from 'ant-design-vue'
import { PlusOutlined, PictureOutlined } from '@ant-design/icons-vue'
import dayjs from 'dayjs'
import * as XLSX from 'xlsx'

const tableData = ref([])
const loading = ref(false)
const selectedRowKeys = ref([])
const searchForm = reactive({ title: '', merchant_id: '', status: '' })
const pagination = reactive({ current: 1, pageSize: 20, total: 0, showSizeChanger: true, showTotal: (t) => `共 ${t} 条` })

const rowSelection = {
  selectedRowKeys,
  onChange: (keys, rows) => {
    selectedRowKeys.value = keys
    selectedRecord.value = rows.length > 0 ? rows[0] : null
  }
}

// 文件上传 refs
const coverInputRef = ref(null)
const bannerInputRef = ref(null)
const cropperWrapRef = ref(null)
const cropperImgRef = ref(null)
const cropperCanvasRef = ref(null)

// 裁剪相关状态
const cropperVisible = ref(false)
const cropperImageSrc = ref('')
const cropperOutputWidth = ref(750)
const cropperOutputHeight = ref(400)
const cropperUploading = ref(false)
const cropperTargetType = ref('cover')
const cropperTargetIndex = ref(-1)
const canvasWidth = ref(600)
const canvasHeight = ref(400)

// 裁剪参数
const cropperImage = ref({
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  naturalWidth: 0,
  naturalHeight: 0
})

const cropperSelection = ref({
  x: 50,
  y: 50,
  width: 500,
  height: 300
})

const cropperImageStyle = ref('')
const cropperSelectionStyle = ref('')
const isDragging = ref(false)
const isResizing = ref(false)
const dragStart = ref({ x: 0, y: 0 })
const resizeType = ref('')
const initialSelection = ref({ x: 0, y: 0, width: 0, height: 0 })

// 触发封面图上传
const triggerCoverUpload = () => {
  coverInputRef.value?.click()
}

// 触发轮播图上传
const triggerBannerUpload = () => {
  bannerInputRef.value?.click()
}

// 文件选择后打开裁剪模态框
const handleCoverFileSelect = (event) => {
  const file = event.target.files[0]
  if (!file) return
  
  const reader = new FileReader()
  reader.onload = (e) => {
    cropperImageSrc.value = e.target.result
    cropperTargetType.value = 'cover'
    cropperTargetIndex.value = -1
    cropperOutputWidth.value = 750
    cropperOutputHeight.value = 400
    cropperVisible.value = true
    resetCropper()
  }
  reader.readAsDataURL(file)
  
  event.target.value = ''
}

const handleBannerFileSelect = (event) => {
  const files = Array.from(event.target.files)
  if (files.length === 0) return
  
  const file = files[0]
  const reader = new FileReader()
  reader.onload = (e) => {
    cropperImageSrc.value = e.target.result
    cropperTargetType.value = 'banner'
    cropperTargetIndex.value = -1
    cropperOutputWidth.value = 750
    cropperOutputHeight.value = 400
    cropperVisible.value = true
    resetCropper()
  }
  reader.readAsDataURL(file)
  
  event.target.value = ''
}

// 打开裁剪模态框（编辑已上传的图片）
const openCropperModal = (type, index = -1) => {
  const imgSrc = type === 'cover' ? form.cover_image : form.banner_images[index]
  if (!imgSrc) return
  
  cropperImageSrc.value = imgSrc
  cropperTargetType.value = type
  cropperTargetIndex.value = index
  cropperOutputWidth.value = 750
  cropperOutputHeight.value = 400
  cropperVisible.value = true
  resetCropper()
}

// 图片加载完成
const onCropperImageLoad = () => {
  const img = cropperImgRef.value
  const wrap = cropperWrapRef.value
  if (!img || !wrap) return
  
  cropperImage.value.naturalWidth = img.naturalWidth
  cropperImage.value.naturalHeight = img.naturalHeight
  
  canvasWidth.value = wrap.clientWidth
  canvasHeight.value = wrap.clientHeight
  
  // 计算初始显示尺寸和位置
  const wrapWidth = canvasWidth.value
  const wrapHeight = canvasHeight.value
  
  const scaleX = wrapWidth / img.naturalWidth
  const scaleY = wrapHeight / img.naturalHeight
  const scale = Math.min(scaleX, scaleY, 1)
  
  cropperImage.value.scale = scale
  cropperImage.value.x = (wrapWidth - img.naturalWidth * scale) / 2
  cropperImage.value.y = (wrapHeight - img.naturalHeight * scale) / 2
  cropperImage.value.rotation = 0
  
  updateCropperImageStyle()
  
  // 设置初始裁剪框
  const outputRatio = cropperOutputWidth.value / cropperOutputHeight.value
  let selWidth = wrapWidth * 0.8
  let selHeight = selWidth / outputRatio
  
  if (selHeight > wrapHeight * 0.8) {
    selHeight = wrapHeight * 0.8
    selWidth = selHeight * outputRatio
  }
  
  cropperSelection.value = {
    x: (wrapWidth - selWidth) / 2,
    y: (wrapHeight - selHeight) / 2,
    width: selWidth,
    height: selHeight
  }
  
  updateCropperSelectionStyle()
  updatePreview()
}

// 更新图片样式
const updateCropperImageStyle = () => {
  const img = cropperImage.value
  cropperImageStyle.value = `transform: translate(${img.x}px, ${img.y}px) scale(${img.scale});`
}

// 更新裁剪框样式
const updateCropperSelectionStyle = () => {
  const sel = cropperSelection.value
  cropperSelectionStyle.value = `
    left: ${sel.x}px;
    top: ${sel.y}px;
    width: ${sel.width}px;
    height: ${sel.height}px;
  `
}

// 隐藏区域样式
const getMaskStyle = (position) => {
  const sel = cropperSelection.value
  const wrap = cropperWrapRef.value
  if (!wrap) return ''
  
  const w = wrap.clientWidth
  const h = wrap.clientHeight
  
  if (position === 'top') {
    return `height: ${sel.y}px; top: 0; left: 0; right: 0;`
  } else if (position === 'bottom') {
    return `height: ${h - sel.y - sel.height}px; bottom: 0; left: 0; right: 0;`
  } else if (position === 'left') {
    return `width: ${sel.x}px; top: ${sel.y}px; bottom: ${h - sel.y - sel.height}px; left: 0;`
  } else if (position === 'right') {
    return `width: ${w - sel.x - sel.width}px; top: ${sel.y}px; bottom: ${h - sel.y - sel.height}px; right: 0;`
  }
  return ''
}

// 开始图片拖拽
const startImageDrag = (e) => {
  // 如果点击的是调整大小的手柄，不处理
  if (e.target.classList.contains('resize-handle')) return
  
  isDragging.value = true
  dragStart.value = { x: e.clientX, y: e.clientY }
  e.preventDefault()
}

// 开始裁剪框调整大小
const startSelectionDrag = (type, e) => {
  isResizing.value = true
  dragStart.value = { x: e.clientX, y: e.clientY }
  resizeType.value = type
  initialSelection.value = { ...cropperSelection.value }
  e.stopPropagation()
  e.preventDefault()
}

// 拖拽处理
const doDrag = (e) => {
  if (!isDragging.value && !isResizing.value) return
  
  const wrap = cropperWrapRef.value
  if (!wrap) return
  
  const dx = e.clientX - dragStart.value.x
  const dy = e.clientY - dragStart.value.y
  
  if (isDragging.value) {
    // 移动图片
    cropperImage.value.x += dx
    cropperImage.value.y += dy
    dragStart.value = { x: e.clientX, y: e.clientY }
    updateCropperImageStyle()
    updatePreview()
  } else if (isResizing.value) {
    // 调整裁剪框
    const sel = cropperSelection.value
    const minSize = 50
    
    switch (resizeType.value) {
      case 'tl':
        {
          const newX = initialSelection.value.x + dx
          const newY = initialSelection.value.y + dy
          const newWidth = initialSelection.value.x + initialSelection.value.width - newX
          const newHeight = initialSelection.value.y + initialSelection.value.height - newY
          if (newWidth > minSize && newHeight > minSize && newX >= 0 && newY >= 0) {
            sel.x = newX
            sel.y = newY
            sel.width = newWidth
            sel.height = newHeight
          }
        }
        break
      case 'tr':
        {
          const newY = initialSelection.value.y + dy
          const newWidth = initialSelection.value.width + dx
          const newHeight = initialSelection.value.y + initialSelection.value.height - newY
          if (newWidth > minSize && newHeight > minSize && newY >= 0) {
            sel.y = newY
            sel.width = Math.max(minSize, newWidth)
            sel.height = newHeight
          }
        }
        break
      case 'bl':
        {
          const newX = initialSelection.value.x + dx
          const newWidth = initialSelection.value.x + initialSelection.value.width - newX
          const newHeight = initialSelection.value.height + dy
          if (newWidth > minSize && newHeight > minSize && newX >= 0) {
            sel.x = newX
            sel.width = newWidth
            sel.height = Math.max(minSize, newHeight)
          }
        }
        break
      case 'br':
        {
          const newWidth = initialSelection.value.width + dx
          const newHeight = initialSelection.value.height + dy
          sel.width = Math.max(minSize, newWidth)
          sel.height = Math.max(minSize, newHeight)
        }
        break
    }
    
    updateCropperSelectionStyle()
    updatePreview()
  }
}

// 结束拖拽
const endDrag = () => {
  isDragging.value = false
  isResizing.value = false
}

// 缩放图片
const zoomImage = (delta) => {
  const newScale = Math.max(0.1, Math.min(3, cropperImage.value.scale + delta))
  
  // 以裁剪框中心为基准缩放
  const sel = cropperSelection.value
  const centerX = sel.x + sel.width / 2
  const centerY = sel.y + sel.height / 2
  
  const oldScale = cropperImage.value.scale
  cropperImage.value.scale = newScale
  
  // 调整位置保持中心点不变
  const scaleRatio = newScale / oldScale
  cropperImage.value.x = centerX - (centerX - cropperImage.value.x) * scaleRatio
  cropperImage.value.y = centerY - (centerY - cropperImage.value.y) * scaleRatio
  
  updateCropperImageStyle()
  updatePreview()
}

// 旋转图片
const rotateImage = (degrees) => {
  cropperImage.value.rotation = (cropperImage.value.rotation + degrees) % 360
  updateCropperImageStyle()
}

// 重置
const resetCropper = () => {
  setTimeout(() => {
    onCropperImageLoad()
  }, 50)
}

// 设置裁剪尺寸
const setCropperSize = (width, height) => {
  cropperOutputWidth.value = width
  cropperOutputHeight.value = height
  
  const wrap = cropperWrapRef.value
  if (!wrap) return
  
  const wrapWidth = canvasWidth.value
  const wrapHeight = canvasHeight.value
  const outputRatio = width / height
  
  let selWidth = wrapWidth * 0.8
  let selHeight = selWidth / outputRatio
  
  if (selHeight > wrapHeight * 0.8) {
    selHeight = wrapHeight * 0.8
    selWidth = selHeight * outputRatio
  }
  
  if (selWidth > wrapWidth * 0.8) {
    selWidth = wrapWidth * 0.8
    selHeight = selWidth / outputRatio
  }
  
  cropperSelection.value = {
    x: (wrapWidth - selWidth) / 2,
    y: (wrapHeight - selHeight) / 2,
    width: selWidth,
    height: selHeight
  }
  
  updateCropperSelectionStyle()
  updatePreview()
}

// 更新预览
const updatePreview = () => {
  const canvas = cropperCanvasRef.value
  const img = cropperImgRef.value
  if (!canvas || !img || !cropperSelection.value) return
  
  const ctx = canvas.getContext('2d')
  const outputWidth = cropperOutputWidth.value
  const outputHeight = cropperOutputHeight.value
  
  canvas.width = outputWidth
  canvas.height = outputHeight
  
  const sel = cropperSelection.value
  const imgState = cropperImage.value
  
  // 计算裁剪区域相对于图片的位置
  // img.x 和 img.y 是图片左上角相对于容器的偏移
  // scale 是图片的缩放比例
  // sel.x, sel.y, sel.width, sel.height 是裁剪框相对于容器的位置
  
  // 裁剪框左上角在"图片坐标系"中的位置
  const cropXInImage = -imgState.x / imgState.scale
  const cropYInImage = -imgState.y / imgState.scale
  
  // 实际裁剪区域在原图中的位置
  const sx = cropXInImage + sel.x / imgState.scale
  const sy = cropYInImage + sel.y / imgState.scale
  const sw = sel.width / imgState.scale
  const sh = sel.height / imgState.scale
  
  // 确保裁剪区域在图片范围内
  const clipX = Math.max(0, sx)
  const clipY = Math.max(0, sy)
  const clipW = Math.min(img.naturalWidth - clipX, sw - (clipX - sx))
  const clipH = Math.min(img.naturalHeight - clipY, sh - (clipY - sy))
  
  ctx.clearRect(0, 0, outputWidth, outputHeight)
  
  if (clipW > 0 && clipH > 0) {
    ctx.drawImage(img, clipX, clipY, clipW, clipH, 0, 0, outputWidth, outputHeight)
  }
}

// 关闭裁剪模态框
const closeCropperModal = () => {
  cropperVisible.value = false
  cropperImageSrc.value = ''
  cropperTargetIndex.value = -1
}

// 上传裁剪后的图片
const uploadCroppedImage = async () => {
  cropperUploading.value = true
  
  try {
    const canvas = cropperCanvasRef.value
    if (!canvas) {
      message.error('请先选择图片')
      return
    }
    
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9)
    
    const blob = await fetch(dataUrl).then(res => res.blob())
    const file = new File([blob], 'cropped-image.jpg', { type: 'image/jpeg' })
    
    const formData = new FormData()
    formData.append('file', file)
    
    const response = await fetch('http://localhost:3000/campaigns/upload', {
      method: 'POST',
      body: formData
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.url) {
        const imageUrl = 'http://localhost:3000' + result.url
        
        if (cropperTargetType.value === 'cover') {
          form.cover_image = imageUrl
          message.success('封面裁剪并上传成功')
        } else {
          if (cropperTargetIndex.value >= 0) {
            form.banner_images[cropperTargetIndex.value] = imageUrl
            message.success('轮播图裁剪并上传成功')
          } else {
            if (!form.banner_images) {
              form.banner_images = []
            }
            form.banner_images.push(imageUrl)
            message.success('轮播图裁剪并上传成功')
          }
        }
        
        closeCropperModal()
      } else {
        message.error('上传失败')
      }
    } else {
      message.error('上传失败')
    }
  } catch (error) {
    console.error('裁剪上传失败:', error)
    message.error('裁剪上传失败，请重试')
  } finally {
    cropperUploading.value = false
  }
}

const handleTableChange = (pagination, filters, sorter, extra) => {
  if (extra.action === 'selectRow' && extra.selectedRows.length > 0) {
    selectedRecord.value = extra.selectedRows[0]
  }
}

// 弹窗相关
const modalVisible = ref(false)
const modalLoading = ref(false)
const isEdit = ref(false)
const formRef = ref(null)
const batchModalVisible = ref(false)
const activeOtherTab = ref('share')

const form = reactive({
  id: null,
  title: '',
  merchant_id: '',
  cover_image: '',
  original_price: 0,
  stock: 100,
  start_time: null,
  end_time: null,
  verify_end_time: null,
  music_url: '',
  // 通用活动页配置
  activity_template: 'none',
  bg_image: '',
  top_image: '',
  notice_text: '',
  notice_speed: 15,
  subtitles: [],
  original_price_activity: 0,
  service_items: [],
  group_buy_tiers: [],
  internal_enabled: false,
  internal_staff_password: '',
  internal_boss_password: '',
  image_type: 'single',
  carousel_height: 1200,
  virtual_views: 100,
  virtual_participates: 50,
  virtual_shares: 30,
  virtual_registrations: 80,
  btn1_text: '',
  btn1_amount: 0,
  btn2_text: '',
  btn2_amount: 0,
  btn3_text: '',
  btn3_amount: 0,
  shop_name: '',
  shop_phone: '',
  shop_address: '',
  latitude: '',
  longitude: '',
  nav_bg_color: '#FFFFFF',
  share_title: '',
  share_desc: '',
  share_copywriting: '',
  enable_scroll_notice: false,
  countdown_font_color: '#f6f5f5',
  countdown_bg_color: '#0b0101',
  select_color: '#ff8c00',
  single_condition: 'close',
  min_org_count: 1,
  max_org_count: 3,
  min_course_count: 3,
  max_course_count: 3,
  fields: [
    { type: 'text', label: '姓名：', placeholder: '请输入姓名', options: '' },
    { type: 'phone', label: '电话：', placeholder: '请输入电话', options: '' },
    { type: 'radio', label: '新老客：', placeholder: '请选择新老客', options: '新顾客|老顾客' }
  ],
  end_text: '',
  end_image: '',
  rich_content: '',
  force_commission: false,
  distribution_ranking: false,
  distribution_channel: 'wechat',
  commission_total: 0,
  commission_desc: '',
  customer_distribution: 'close',
  employee_distribution: 'close',
  employee_trace_reward: false,
  invite_redpacket_enabled: false,
  redpacket_total: 0,
  redpacket_daily_limit: 0,
  redpacket_per_user_limit: 1,
  browse_seconds: 5,
  redpacket_min_amount: 0.01,
  redpacket_max_amount: 1.00,
  redpacket_restrict_regions: '',
  show_complaint_phone: false,
  enable_consult_input: false,
  support_phone: '',
  support_website: '',
  complaint_phone: '',
  group_purchase_mode: 'close',
  allow_group_buy: false,
  enable_group_purchase: false,
  nearby_group: false,
  unlimited_members: false,
  team_ranking: false,
  phone_adjust_group: false,
  max_groups_per_user: 1,
  group_member_count: 2,
  enable_danmu: false,
  enable_verification: false,
  virtual_avatar: false,
  fans_ranking: false,
  payment_tip: false,
  promotion_list: false,
  invitation_list: false,
  ad_list: false,
  latest_orders: false,
  mobile_refund: false,
  mobile_modify_order: false,
  danmu_lines: 2,
  merchant_rate: 0.006,
  verification_times: 1,
  bottom_tip_label: '',
  payment_popup_image: '',
  banned_keywords: '',
  restricted_areas: '',
  splash_screen_status: 'disabled',
  splash_screen_copy_content: '',
  payment_tip_content: '',
  poster_url: '',
  banner_images: [],
  detail_images: []
})

const fieldColumns = [
  { title: '类型', key: 'type', width: 120 },
  { title: '标签', key: 'label', width: 120 },
  { title: '提示', key: 'placeholder', width: 150 },
  { title: '内容', key: 'options', width: 150 },
  { title: '操作', key: 'action', width: 120 }
]

const addField = () => {
  form.fields.push({ type: 'text', label: '', placeholder: '', options: '' })
}

const removeField = (index) => {
  form.fields.splice(index, 1)
}

const moveField = (index, direction) => {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= form.fields.length) return
  const temp = form.fields[index]
  form.fields[index] = form.fields[newIndex]
  form.fields[newIndex] = temp
}

// 通用活动页配置方法
const addSubtitle = () => {
  form.subtitles.push({ text: '', color: '#FFFFFF', animation: 'scroll', speed: 8, fontSize: 28 })
}
const removeSubtitle = (idx) => {
  form.subtitles.splice(idx, 1)
}
const addServiceItem = () => {
  form.service_items.push({ name: '', price: '', duration: '' })
}
const removeServiceItem = (idx) => {
  form.service_items.splice(idx, 1)
}
const addGroupBuyTier = () => {
  form.group_buy_tiers.push({ invite_count: 1, reward: '' })
}
const removeGroupBuyTier = (idx) => {
  form.group_buy_tiers.splice(idx, 1)
}

const uploadFile = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  try {
    const response = await fetch('http://localhost:3000/campaigns/upload', {
      method: 'POST',
      body: formData,
    })
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.url) {
        return 'http://localhost:3000' + result.url
      }
    }
    message.error('上传失败')
    return null
  } catch (e) {
    message.error('上传失败')
    return null
  }
}

const handleActivityBgUpload = async (file) => {
  const url = await uploadFile(file)
  if (url) form.bg_image = url
  return false
}
const handleActivityTopUpload = async (file) => {
  const url = await uploadFile(file)
  if (url) form.top_image = url
  return false
}

const handleBatchDelete = () => {
  batchModalVisible.value = true
}

const confirmBatchDelete = () => {
  message.success(`已删除 ${selectedRowKeys.value.length} 项`)
  batchModalVisible.value = false
}
const rules = {
  title: [{ required: true, message: '请输入活动名称' }],
  merchant_name: [{ required: true, message: '请选择收款商户' }],
  start_time: [{ required: true, message: '请选择开始时间' }],
  end_time: [{ required: true, message: '请选择结束时间' }],
  budget: [{ required: true, message: '请输入活动预算' }]
}

// 图片预览
const previewVisible = ref(false)
const previewImage = ref('')
const currentEditRecord = ref(null)

// 海报编辑
const posterVisible = ref(false)
const posterUrl = ref('')
const currentPosterRecord = ref(null)

// 统计弹窗
const statsModalVisible = ref(false)
const currentRecord = ref(null)
const selectedRecord = ref(null)

// 表格列定义
const columns = [
  { title: '首图', key: 'coverImage', width: 60, slots: { customRender: 'coverImage' } },
  { title: '活动状态', key: 'status', width: 120, slots: { customRender: 'status' } },
  { title: '活动信息', key: 'info', width: 200, slots: { customRender: 'info' } },
  { title: '活动时间', key: 'time', width: 180, slots: { customRender: 'time' } },
  { title: '基本数据', key: 'basicData', width: 180, slots: { customRender: 'basicData' } },
  { title: '结算数据', key: 'settleData', width: 250, slots: { customRender: 'settleData' } },
  { title: '其他功能', key: 'otherFunc', width: 150, slots: { customRender: 'otherFunc' } },
  { title: '解冻时间', key: 'unfreezeTime', width: 100, slots: { customRender: 'unfreezeTime' } },
  { title: '操作', key: 'action', width: 200, fixed: 'right', slots: { customRender: 'action' } }
]

// 计算解冻时间（结束时间+7天）
const calculateUnfreezeTime = (endTime) => {
  return dayjs(endTime).add(7, 'day').format('YYYY-MM-DD HH:mm:ss')
}

const loadData = async () => {
  loading.value = true
  try {
    const params = new URLSearchParams({
      page: pagination.current,
      limit: pagination.pageSize
    })
    
    if (searchForm.title) params.append('title', searchForm.title)
    if (searchForm.status) params.append('status', searchForm.status)
    
    const response = await fetch(`http://localhost:3000/campaigns?${params}`)
    
    if (response.ok) {
      const data = await response.json()
      tableData.value = (data.data || []).map(item => ({
        ...item,
        views: item.statistics?.views || 0,
        participates: item.statistics?.participates || 0,
        registrations: item.statistics?.registrations || 0,
        payments: item.statistics?.payments || 0,
        offline: item.statistics?.offline || 0,
        revenue: 0,
        fee: 0,
        commission: 0,
        redPacket: 0,
        withdraw: 0,
        balance: 0,
        unfreeze_status: item.status === 'ended' ? 'pending' : 'active',
        unfreeze_time: item.status === 'ended' ? calculateUnfreezeTime(item.end_time) : null
      }))
      pagination.total = data.total || 0
    } else {
      message.error('获取活动列表失败')
    }
  } catch (error) {
    console.error('加载数据失败:', error)
    message.error('网络错误，请检查后端服务是否启动')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => { loadData() }
const handleReset = () => { searchForm.title = ''; searchForm.merchant_id = ''; searchForm.status = ''; loadData() }

const getStatusColor = (s) => ({ draft: 'orange', active: 'green', paused: 'volcano', ended: 'red' }[s] || 'default')
const getStatusText = (s) => ({ draft: '未开始', active: '进行中', paused: '已暂停', ended: '已结束' }[s] || s)
const formatDateTime = (d) => d ? dayjs(d).format('YYYY-MM-DD HH:mm:ss') : ''

// 图片预览
const handlePreview = (record) => {
  currentEditRecord.value = record
  previewImage.value = record.cover_image || ''
  previewVisible.value = true
}

// 图片上传
const handleUpload = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  
  try {
    const response = await fetch('http://localhost:3000/campaigns/upload', {
      method: 'POST',
      body: formData
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.url) {
        const fullUrl = 'http://localhost:3000' + result.url
        previewImage.value = fullUrl
        form.cover_image = fullUrl
        if (currentEditRecord.value) {
          currentEditRecord.value.cover_image = fullUrl
        }
        message.success('封面上传成功')
      }
    } else {
      message.error('上传失败')
    }
  } catch (error) {
    console.error('上传失败:', error)
    message.error('上传失败，请检查网络')
  }
  
  return false
}

// 编辑海报
const handleEditPoster = (record) => {
  currentPosterRecord.value = record
  posterUrl.value = record.poster_url || ''
  posterVisible.value = true
}

// 海报上传
const handlePosterUpload = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  
  try {
    const response = await fetch('http://localhost:3000/campaigns/upload', {
      method: 'POST',
      body: formData
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.url) {
        posterUrl.value = 'http://localhost:3000' + result.url
        if (currentPosterRecord.value) {
          currentPosterRecord.value.poster_url = result.url
        }
        message.success('海报上传成功')
      }
    } else {
      message.error('上传失败')
    }
  } catch (error) {
    console.error('上传失败:', error)
    message.error('上传失败，请检查网络')
  }
  
  return false
}

// 详情图上传
const handleDetailImageUpload = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  
  try {
    const response = await fetch('http://localhost:3000/campaigns/upload', {
      method: 'POST',
      body: formData
    })
    
    if (response.ok) {
      const result = await response.json()
      if (result.success && result.url) {
        const imageUrl = 'http://localhost:3000' + result.url
        if (!form.detail_images) {
          form.detail_images = []
        }
        form.detail_images.push(imageUrl)
        message.success('详情图上传成功')
      }
    } else {
      message.error('上传失败')
    }
  } catch (error) {
    console.error('上传失败:', error)
    message.error('上传失败，请检查网络')
  }
  
  return false
}

// 移动详情图
const moveDetailImage = (index, direction) => {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= form.detail_images.length) return
  const temp = form.detail_images[index]
  form.detail_images[index] = form.detail_images[newIndex]
  form.detail_images[newIndex] = temp
}

// 删除详情图
const removeDetailImage = (index) => {
  form.detail_images.splice(index, 1)
}

// 预览详情图
const previewDetailImageVisible = ref(false)
const previewDetailImageUrl = ref('')
const handlePreviewDetailImage = (url) => {
  previewDetailImageUrl.value = url
  previewDetailImageVisible.value = true
}

// 移动轮播图
const moveBannerImage = (index, direction) => {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= form.banner_images.length) return
  const temp = form.banner_images[index]
  form.banner_images[index] = form.banner_images[newIndex]
  form.banner_images[newIndex] = temp
}

// 删除轮播图
const removeBannerImage = (index) => {
  form.banner_images.splice(index, 1)
}

// 预览轮播图
const previewBannerImageVisible = ref(false)
const previewBannerImageUrl = ref('')
const handlePreviewBannerImage = (url) => {
  previewBannerImageUrl.value = url
  previewBannerImageVisible.value = true
}

// 预览封面图
const handlePreviewCoverImage = () => {
  if (form.cover_image) {
    previewBannerImageUrl.value = form.cover_image
    previewBannerImageVisible.value = true
  }
}

// 复制注册链接
const handleCopyLink = (record) => {
  const url = record.register_url || `https://example.com/register/${record.campaign_id}`
  navigator.clipboard.writeText(url).then(() => {
    message.success('注册链接已复制到剪贴板')
  }).catch(() => {
    message.error('复制失败，请手动复制')
  })
}

// 切换激活状态
const handleToggleStatus = async (record) => {
  const action = record.status === 'active' ? '冻结' : '激活'
  
  try {
    const response = await fetch(`http://localhost:3000/campaigns/${record.id}/toggle`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (response.ok) {
      const result = await response.json()
      record.status = result.status
      message.success(`活动已${action}`)
    } else {
      const error = await response.json()
      message.error(error.message || '操作失败')
    }
  } catch (error) {
    console.error(`${action}活动失败:`, error)
    message.error('网络错误，请检查后端服务是否启动')
  }
}

// 解冻
const handleUnfreeze = (record) => {
  if (record.status !== 'ended') {
    message.warning('只能对已结束的活动进行解冻')
    return
  }
  if (record.unfreeze_status === 'unfrozen') {
    message.info('该活动已经解冻')
    return
  }
  Modal.confirm({
    title: '确认解冻',
    content: `确定要解冻活动"${record.title}"的分账吗？解冻后余额将可提现。`,
    okText: '确认解冻',
    cancelText: '取消',
    onOk: () => {
      record.unfreeze_status = 'unfrozen'
      record.unfreeze_time = null
      message.success('解冻成功，余额已可提现')
    }
  })
}

const showCreateModal = () => {
  isEdit.value = false
  posterUrl.value = ''
  previewImage.value = ''
  
  // 重置表单数据
  form.id = null
  form.title = ''
  form.merchant_id = '双美拓客1718143771'
  form.cover_image = ''
  form.banner_images = []
  form.detail_images = []
  form.original_price = 0
  form.stock = 100
  form.start_time = null
  form.end_time = null
  form.verify_end_time = null
  form.music_url = ''
  form.activity_template = 'none'
  form.bg_image = ''
  form.top_image = ''
  form.notice_text = ''
  form.notice_speed = 15
  form.subtitles = []
  form.original_price_activity = 0
  form.service_items = []
  form.group_buy_tiers = []
  form.internal_enabled = false
  form.internal_staff_password = ''
  form.internal_boss_password = ''
  form.image_type = 'single'
  form.carousel_height = 1200
  form.virtual_views = 100
  form.virtual_participates = 50
  form.virtual_shares = 30
  form.virtual_registrations = 80
  form.btn1_amount = 0
  form.shop_name = ''
  form.shop_phone = ''
  form.shop_address = ''
  form.description = ''
  form.poster_url = ''
  
  modalVisible.value = true
}

const handleEdit = (record) => {
  isEdit.value = true
  posterVisible.value = false
  
  const formatImageUrl = (url) => {
    if (!url) return ''
    if (url.startsWith('http://') || url.startsWith('https://')) return url
    return 'http://localhost:3000' + url
  }
  
  const bannerImages = (record.banner_images || []).map(formatImageUrl)
  const detailImages = (record.settings?.detail_images || []).map(formatImageUrl)
  
  form.id = record.id
  form.title = record.title
  form.merchant_id = record.merchant_id || ''
  form.cover_image = formatImageUrl(record.cover_image)
  form.banner_images = bannerImages
  form.detail_images = detailImages
  form.original_price = record.settings?.original_price || record.budget * 2 || 0
  form.stock = record.settings?.stock || 100
  form.start_time = record.start_time ? dayjs(record.start_time) : null
  form.end_time = record.end_time ? dayjs(record.end_time) : null
  form.verify_end_time = null
  form.budget = record.budget || 0
  form.btn1_amount = record.budget || 0
  form.status = record.status
  form.description = record.description || ''
  form.shop_name = record.merchant_name || ''
  form.shop_phone = ''
  form.image_type = record.image_type || 'single'
  form.carousel_height = record.carousel_height || 1200
  form.virtual_views = record.statistics?.views || record.settings?.virtual_views || 0
  form.virtual_participates = record.statistics?.participates || record.settings?.virtual_participates || 0
  form.virtual_shares = record.statistics?.payments || record.settings?.virtual_shares || 0
  form.virtual_registrations = record.statistics?.registrations || record.settings?.virtual_registrations || 0
  form.poster_url = record.poster_url || ''
  
  // 通用活动页配置
  const s = record.settings || {}
  form.activity_template = s.template || 'none'
  form.bg_image = formatImageUrl(s.bg_image)
  form.top_image = formatImageUrl(s.top_image)
  form.music_url = s.music_url || ''
  form.notice_text = s.notice_text || ''
  form.notice_speed = s.notice_speed || 15
  form.subtitles = (s.subtitles || []).map(sub => ({ ...sub }))
  form.original_price_activity = s.original_price || 0
  form.service_items = (s.service_items || []).map(item => ({ ...item }))
  form.group_buy_tiers = (s.group_buy_tiers || []).map(tier => ({ ...tier }))
  form.internal_enabled = !!s.internal_enabled
  form.internal_staff_password = s.internal_staff_password || ''
  form.internal_boss_password = s.internal_boss_password || ''

  modalVisible.value = true
}

const handleSubmit = async () => {
  if (!form.title) {
    message.error('请输入活动名称')
    return
  }
  if (!form.start_time) {
    message.error('请选择开始时间')
    return
  }
  if (!form.end_time) {
    message.error('请选择结束时间')
    return
  }
  
  modalLoading.value = true
  
  const toRelativePath = (url) => {
    if (!url) return ''
    if (url.startsWith('http://localhost:3000')) {
      return url.replace('http://localhost:3000', '')
    }
    return url
  }
  
  const bannerImages = (form.banner_images || []).map(toRelativePath)
  const detailImages = (form.detail_images || []).map(toRelativePath)
  
  let coverImage = toRelativePath(form.cover_image)
  if (form.image_type === 'carousel' && bannerImages.length > 0 && !coverImage) {
    coverImage = bannerImages[0]
  }
  
  try {
    const submitData = {
      title: form.title,
      description: form.description || '',
      type: 'lottery',
      start_time: form.start_time ? dayjs(form.start_time).format('YYYY-MM-DD HH:mm:ss') : null,
      end_time: form.end_time ? dayjs(form.end_time).format('YYYY-MM-DD HH:mm:ss') : null,
      budget: form.btn1_amount || 0,
      cover_image: coverImage,
      banner_images: bannerImages,
      image_type: form.image_type || 'single',
      carousel_height: form.carousel_height || 1200,
      settings: {
        original_price: form.original_price || 0,
        stock: form.stock || 100,
        virtual_views: form.virtual_views || 0,
        virtual_shares: form.virtual_shares || 0,
        virtual_registrations: form.virtual_registrations || 0,
        virtual_participates: form.virtual_participates || 0,
        detail_images: detailImages,
        // 通用活动页配置
        template: form.activity_template || 'none',
        bg_image: toRelativePath(form.bg_image),
        top_image: toRelativePath(form.top_image),
        music_url: form.music_url || '',
        notice_text: form.notice_text || '',
        notice_speed: form.notice_speed || 15,
        subtitles: form.subtitles || [],
        service_items: form.service_items || [],
        group_buy_tiers: form.group_buy_tiers || [],
        internal_enabled: !!form.internal_enabled,
        internal_staff_password: form.internal_staff_password || '',
        internal_boss_password: form.internal_boss_password || '',
      },
      statistics: {
        views: form.virtual_views || 0,
        participates: form.virtual_participates || 0,
        registrations: form.virtual_registrations || 0,
        payments: form.virtual_shares || 0,
        offline: 0
      }
    }
    
    if (isEdit.value) {
      submitData.poster_url = posterUrl.value || ''
    }

    const url = isEdit.value 
      ? `http://localhost:3000/campaigns/${form.id}`
      : 'http://localhost:3000/campaigns'
    
    const method = isEdit.value ? 'PATCH' : 'POST'
    
    const token = localStorage.getItem('token')
    
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(submitData)
    })
    
    const result = await response.json()
    
    if (response.ok) {
      modalVisible.value = false
      message.success(isEdit.value ? '活动更新成功' : '活动创建成功')
      loadData()
    } else {
      message.error(result.message || '操作失败')
    }
  } catch (error) {
    console.error('提交失败:', error)
    message.error('网络错误，请检查后端服务是否启动')
  } finally {
    modalLoading.value = false
  }
}

const handleViewData = (record) => {
  currentRecord.value = record
  statsModalVisible.value = true
}

// 导出Excel
const handleExport = () => {
  const exportData = tableData.value.map(item => ({
    '活动编号': item.campaign_id,
    '活动标题': item.title,
    '收款商户': item.merchant_name,
    '活动状态': getStatusText(item.status),
    '开始时间': formatDateTime(item.start_time),
    '结束时间': formatDateTime(item.end_time),
    '浏览': item.views,
    '参与': item.participates,
    '报名': item.registrations,
    '支付': item.payments,
    '线下': item.offline,
    '收款': item.revenue,
    '手续费': item.fee,
    '佣金': item.commission,
    '红包': item.redPacket,
    '提现': item.withdraw,
    '余额': item.balance,
    '解冻时间': formatDateTime(item.unfreeze_time)
  }))

  const ws = XLSX.utils.json_to_sheet(exportData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '活动列表')
  XLSX.writeFile(wb, `活动列表_${dayjs().format('YYYYMMDDHHmmss')}.xlsx`)
  message.success('导出成功')
}

onMounted(() => { loadData() })
</script>

<style scoped>
.campaign-page { padding: 24px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; font-size: 14px; }
.search-card { margin-bottom: 16px; }

/* 表格单元格样式 */
.cover-image { width: 60px; height: 60px; border-radius: 4px; overflow: hidden; cursor: pointer; }
.cover-image img { width: 100%; height: 100%; object-fit: cover; }
.cover-placeholder { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #f5f5f5; color: #d9d9d9; font-size: 20px; }

.status-cell { font-size: 12px; }
.campaign-id { margin-bottom: 4px; }

.info-cell { font-size: 12px; }
.info-cell .campaign-title { font-weight: 500; margin-bottom: 4px; line-height: 1.4; }
.info-cell .register-link { margin-bottom: 2px; }
.info-cell .merchant-name { color: #666; }

.time-cell { font-size: 12px; }
.time-cell > div { margin-bottom: 2px; }
.time-status { color: #666; }

.data-row { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; }
.data-row span { white-space: nowrap; }

.other-func-cell { display: flex; flex-direction: column; gap: 4px; }
.other-func-cell .func-row { display: flex; gap: 8px; }

.unfreeze-time { font-size: 12px; color: #666; }

/* 页面标题按钮布局 */
.header-actions {
  display: flex;
  gap: 12px;
}

/* 操作列样式 */
.action-cell {
  display: flex;
  gap: 4px;
}

.action-cell :deep(.ant-btn) {
  flex-shrink: 0;
}

/* 表单样式 */
.upload-box {
  border: 2px dashed #d9d9d9;
  border-radius: 4px;
  padding: 20px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.3s;
}

.upload-box:hover {
  border-color: #1890ff;
}

.mt-8 {
  margin-top: 8px;
}

.field-list {
  border: 1px solid #f0f0f0;
  padding: 16px;
  border-radius: 4px;
}

.preview-container { text-align: center; }
.preview-image { max-width: 100%; max-height: 400px; }

.poster-editor { padding: 10px 0; }
.poster-preview { text-align: center; min-height: 200px; display: flex; align-items: center; justify-content: center; }
.poster-preview img { max-width: 100%; max-height: 400px; border-radius: 8px; }
.poster-placeholder { padding: 40px; background: #fafafa; border-radius: 8px; text-align: center; color: #999; }
.poster-info { margin: 16px 0; }
.poster-upload { margin-top: 16px; }
.poster-upload p { margin-bottom: 8px; color: #666; }
.upload-tip { font-size: 12px; color: #999; margin-top: 8px; }

.cover-upload-wrapper { min-height: 100px; }
.cover-preview { position: relative; width: 200px; height: 120px; border-radius: 8px; overflow: hidden; border: 1px solid #d9d9d9; }
.cover-preview img { width: 100%; height: 100%; object-fit: cover; }
.cover-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s; }
.cover-preview:hover .cover-overlay { opacity: 1; }

.detail-images-upload { margin-top: 8px; }
.detail-images-upload .upload-tip { color: #999; font-size: 12px; margin-bottom: 12px; }
.detail-images-upload .image-list { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; }
.detail-images-upload .image-item { position: relative; width: 130px; }
.detail-images-upload .image-wrapper { position: relative; width: 130px; height: 130px; border-radius: 8px; overflow: hidden; border: 2px solid #e8e8e8; cursor: pointer; transition: all 0.3s; }
.detail-images-upload .image-wrapper:hover { border-color: #1890ff; transform: scale(1.02); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.detail-images-upload .image-wrapper img { width: 100%; height: 100%; object-fit: cover; }
.detail-images-upload .image-wrapper .image-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s; }
.detail-images-upload .image-wrapper:hover .image-overlay { opacity: 1; }
.detail-images-upload .image-wrapper .image-overlay .image-index { color: white; font-size: 32px; font-weight: bold; }
.detail-images-upload .image-actions { display: flex; justify-content: center; gap: 4px; margin-top: 8px; }
.detail-images-upload .upload-trigger { width: 130px; height: 130px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #d9d9d9; border-radius: 8px; cursor: pointer; transition: all 0.3s; }
.detail-images-upload .upload-trigger:hover { border-color: #1890ff; background: #f0f7ff; }
.detail-images-upload .upload-trigger :deep(.anticon) { font-size: 32px; color: #999; }
.detail-images-upload .upload-trigger div { margin-top: 8px; font-size: 14px; color: #999; }

/* 轮播图上传样式 */
.banner-upload-section { background: #fafafa; border-radius: 8px; padding: 16px; }
.banner-upload-section .upload-tip { color: #666; font-size: 13px; margin-bottom: 16px; }

.banner-image-list { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; }
.banner-image-item { width: 140px; }
.banner-image-wrapper { position: relative; width: 140px; height: 140px; border-radius: 8px; overflow: hidden; border: 2px solid #e8e8e8; cursor: pointer; transition: all 0.3s; }
.banner-image-wrapper.is-cover { border-color: #52c41a; box-shadow: 0 0 0 2px rgba(82, 196, 26, 0.2); }
.banner-image-wrapper:hover { border-color: #1890ff; transform: scale(1.02); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.banner-image-wrapper.is-cover:hover { border-color: #52c41a; }
.banner-image-wrapper img { width: 100%; height: 100%; object-fit: cover; }
.banner-image-wrapper .banner-image-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s; }
.banner-image-wrapper:hover .banner-image-overlay { opacity: 1; }
.banner-image-wrapper .banner-image-overlay .banner-image-index { color: white; font-size: 36px; font-weight: bold; }
.banner-image-wrapper.is-cover .banner-image-overlay { background: rgba(82, 196, 26, 0.7); }
.banner-image-wrapper .cover-badge { position: absolute; top: 8px; left: 8px; background: #52c41a; color: white; font-size: 12px; padding: 2px 8px; border-radius: 4px; font-weight: bold; }
.banner-image-actions { display: flex; justify-content: center; gap: 4px; margin-top: 8px; }

.cover-upload-area { display: flex; justify-content: center; align-items: center; min-height: 200px; }
.cover-preview-large { position: relative; width: 280px; height: 180px; border-radius: 8px; overflow: hidden; border: 2px solid #e8e8e8; cursor: pointer; transition: all 0.3s; }
.cover-preview-large:hover { border-color: #1890ff; transform: scale(1.02); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.cover-preview-large img { width: 100%; height: 100%; object-fit: cover; }
.cover-preview-large .cover-overlay-actions { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(0,0,0,0.6); padding: 8px; display: flex; justify-content: center; gap: 8px; opacity: 0; transition: opacity 0.3s; }
.cover-preview-large:hover .cover-overlay-actions { opacity: 1; }

.upload-trigger-large { width: 280px; height: 180px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #d9d9d9; border-radius: 8px; cursor: pointer; transition: all 0.3s; background: #fff; }
.upload-trigger-large:hover { border-color: #1890ff; background: #f0f7ff; }
.upload-trigger-large :deep(.anticon) { font-size: 48px; color: #d9d9d9; }
.upload-trigger-large div { margin-top: 12px; font-size: 16px; color: #999; }
.upload-trigger-large .upload-hint { font-size: 12px; color: #bfbfbf; margin-top: 4px; }

.upload-trigger-small { width: 140px; height: 140px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #d9d9d9; border-radius: 8px; cursor: pointer; transition: all 0.3s; background: #fff; }
.upload-trigger-small:hover { border-color: #1890ff; background: #f0f7ff; }
.upload-trigger-small :deep(.anticon) { font-size: 32px; color: #d9d9d9; }
.upload-trigger-small div { margin-top: 8px; font-size: 14px; color: #999; }

.carousel-upload-area { display: flex; flex-wrap: wrap; gap: 16px; }

.upload-trigger-box { width: 140px; height: 140px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #d9d9d9; border-radius: 8px; cursor: pointer; transition: all 0.3s; }
.upload-trigger-box:hover { border-color: #1890ff; background: #f0f7ff; }
.upload-trigger-box :deep(.anticon) { font-size: 32px; color: #999; }
.upload-trigger-box div { margin-top: 8px; font-size: 14px; color: #999; }

/* 详情图上传样式 */
.detail-images-upload { background: #fafafa; border-radius: 8px; padding: 16px; }
.detail-images-upload .upload-tip { color: #666; font-size: 13px; margin-bottom: 16px; }

.detail-image-list { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; }
.detail-image-item { width: 140px; }
.detail-image-wrapper { position: relative; width: 140px; height: 140px; border-radius: 8px; overflow: hidden; border: 2px solid #e8e8e8; cursor: pointer; transition: all 0.3s; }
.detail-image-wrapper:hover { border-color: #1890ff; transform: scale(1.02); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.detail-image-wrapper img { width: 100%; height: 100%; object-fit: cover; }
.detail-image-wrapper .detail-image-overlay { position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity 0.3s; }
.detail-image-wrapper:hover .detail-image-overlay { opacity: 1; }
.detail-image-wrapper .detail-image-overlay .detail-image-index { color: white; font-size: 36px; font-weight: bold; }
.detail-image-actions { display: flex; justify-content: center; gap: 4px; margin-top: 8px; }

.detail-upload-trigger { width: 140px; height: 140px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px dashed #d9d9d9; border-radius: 8px; cursor: pointer; transition: all 0.3s; }
.detail-upload-trigger:hover { border-color: #1890ff; background: #f0f7ff; }
.detail-upload-trigger :deep(.anticon) { font-size: 32px; color: #999; }
.detail-upload-trigger div { margin-top: 8px; font-size: 14px; color: #999; }

/* 图片裁剪弹窗样式 */
.cropper-modal-content {
  display: flex;
  gap: 16px;
  min-height: 480px;
}

.cropper-left {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.cropper-main-area {
  position: relative;
  height: 400px;
  background: #1a1a1a;
  border-radius: 8px;
  overflow: hidden;
  cursor: grab;
}

.cropper-main-area:active {
  cursor: grabbing;
}

.cropper-source-image {
  position: absolute;
  transform-origin: 0 0;
  max-width: none;
  user-select: none;
  -webkit-user-drag: none;
}

.cropper-crop-box {
  position: absolute;
  border: 2px solid #fff;
  background: transparent;
  pointer-events: none;
  z-index: 10;
}

.crop-line {
  position: absolute;
  background: rgba(255, 255, 255, 0.5);
  pointer-events: none;
}

.crop-line.vertical {
  top: 0;
  bottom: 0;
  width: 1px;
}

.crop-line.horizontal {
  left: 0;
  right: 0;
  height: 1px;
}

.resize-handle {
  position: absolute;
  width: 14px;
  height: 14px;
  background: #fff;
  border: 2px solid #1890ff;
  border-radius: 50%;
  pointer-events: auto;
  z-index: 20;
}

.resize-handle.top-left { top: -7px; left: -7px; cursor: nw-resize; }
.resize-handle.top-right { top: -7px; right: -7px; cursor: ne-resize; }
.resize-handle.bottom-left { bottom: -7px; left: -7px; cursor: sw-resize; }
.resize-handle.bottom-right { bottom: -7px; right: -7px; cursor: se-resize; }

.cropper-toolbar {
  padding: 12px 0;
  display: flex;
  justify-content: center;
}

.cropper-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.preview-section {
  text-align: center;
}

.preview-title {
  font-size: 13px;
  color: #666;
  margin-bottom: 8px;
}

.preview-box {
  background: #fafafa;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 8px;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 120px;
}

.preview-box canvas {
  max-width: 100%;
  border-radius: 4px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.preview-size {
  font-size: 12px;
  color: #999;
  margin-top: 8px;
}

.size-section {
  padding: 8px 0;
}

.section-title {
  font-size: 13px;
  color: #333;
  margin-bottom: 8px;
  font-weight: 500;
}

.size-inputs {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
}

.size-separator {
  color: #666;
  font-size: 14px;
}

.size-unit {
  color: #999;
  font-size: 12px;
  margin-left: 4px;
}

.size-presets {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.action-section {
  margin-top: auto;
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
</style>
