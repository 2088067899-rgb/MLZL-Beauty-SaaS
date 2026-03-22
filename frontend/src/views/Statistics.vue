<template>
  <div class="stats-page">
    <div class="page-header">
      <h2>数据统计</h2>
      <p>查看平台运营数据报表</p>
    </div>

    <!-- 统计卡片 -->
    <a-row :gutter="16" class="stats-row">
      <a-col :span="6">
        <a-card hoverable>
          <div class="stat-item">
            <div class="stat-number">1,234</div>
            <div class="stat-label">活动总数</div>
          </div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card hoverable>
          <div class="stat-item">
            <div class="stat-number" style="color: #52c41a">856</div>
            <div class="stat-label">参与人数</div>
          </div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card hoverable>
          <div class="stat-item">
            <div class="stat-number" style="color: #faad14">¥567,890</div>
            <div class="stat-label">总发放金额</div>
          </div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card hoverable>
          <div class="stat-item">
            <div class="stat-number" style="color: #1890ff">32%</div>
            <div class="stat-label">转化率</div>
          </div>
        </a-card>
      </a-col>
    </a-row>

    <!-- 图表区域 -->
    <a-row :gutter="16">
      <a-col :span="12">
        <a-card title="活动趋势">
          <div class="chart-placeholder">
            <a-empty description="图表开发中..." />
          </div>
        </a-card>
      </a-col>
      <a-col :span="12">
        <a-card title="金额统计">
          <div class="chart-placeholder">
            <a-empty description="图表开发中..." />
          </div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<style scoped>
.stats-page { padding: 24px; }
.page-header { margin-bottom: 24px; }
.page-header h2 { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
.page-header p { color: #999; }
.stats-row { margin-bottom: 16px; }
.stat-number { font-size: 28px; font-weight: 600; color: #1890ff; }
.stat-label { color: #999; margin-top: 4px; }
.chart-placeholder { height: 300px; display: flex; align-items: center; justify-content: center; }
</style>
