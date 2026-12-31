<template>
    <div class="snow-page">
        <div class="snow-inner">
            <s-layout-tools>
                <template #left>
                    <a-space wrap>
                        <a-input v-model="form.id" placeholder="请输入菜单ID" allow-clear />
                        <a-input v-model="form.name" placeholder="请输入菜单名称" allow-clear />
                        <a-input v-model="form.path" placeholder="路由路径" allow-clear />
                        <a-input v-model="form.permission" placeholder="权限标识" allow-clear />
                        <a-select v-model="form.hide" placeholder="请选择显示状态" allow-clear style="width: 120px">
                            <a-option v-for="item in hideState" :key="item.value" :value="item.value">{{ item.name
                            }}</a-option>
                        </a-select>
                        <a-select v-model="form.disable" placeholder="请选择启用状态" allow-clear style="width: 120px">
                            <a-option v-for="item in disableState" :key="item.value" :value="item.value">{{ item.name
                            }}</a-option>
                        </a-select>
                        <a-button type="primary" @click="performSearch">
                            <template #icon><icon-search /></template>
                            <span>查询</span>
                        </a-button>

                        <a-button @click="onReset">
                            <template #icon>
                                <icon-refresh />
                            </template>
                            <template #default>重置</template>
                        </a-button>
                    </a-space>
                </template>
                <template #right>
                    <a-space wrap>
                        <a-tooltip content="开启后：勾选父级自动勾选其全部子级；勾选子级自动勾选其全部祖先级；取消勾选对称联动">
                            <span>父子联动 <icon-question-circle-fill /></span>
                        </a-tooltip>
                        <a-switch type="round" v-model="menuLinkage" />
                        <a-button type="primary" @click="onAdd" v-hasPerm="['system:menu:add']">
                            <template #icon><icon-plus /></template>
                            <span>新增</span>
                        </a-button>
                        <a-button type="primary" status="success" @click="onExpand">
                            <template #icon>
                                <icon-swap />
                            </template>
                            <span>{{ expand ? "收起" : "展开" }}</span>
                        </a-button>

                        <a-button type="primary" @click="onExport" v-hasPerm="['system:menu:export']">
                            <template #icon><icon-export /></template>
                            <span>导出</span>
                        </a-button>

                        <a-button type="outline" status="success" @click="onImport" v-hasPerm="['system:menu:import']">
                            <template #icon><icon-import /></template>
                            <span>导入</span>
                        </a-button>

                        <a-button type="primary" status="warning" @click="onBackup" v-hasPerm="['system:menu:export']">
                            <template #icon><icon-save /></template>
                            <span>菜单备份</span>
                        </a-button>

                        <a-button type="outline" status="warning" @click="onRestore" v-hasPerm="['system:menu:import']">
                            <template #icon><icon-undo /></template>
                            <span>菜单恢复</span>
                        </a-button>

                        <a-button type="primary" status="danger" @click="onBatchDelete" v-hasPerm="['system:menu:delete']">
                            <template #icon><icon-delete /></template>
                            <span>批量删除</span>
                        </a-button>

                        <!-- 刷新用户权限:全量重建所有角色的 casbin API 权限(页面本身仅管理员可见,不再细分按钮权限) -->
                        <a-button type="outline" status="danger" @click="onRefreshPermissions">
                            <template #icon><icon-refresh /></template>
                            <span>刷新用户权限</span>
                        </a-button>
                    </a-space>
                </template>
            </s-layout-tools>
            <!-- 修改表格数据源为displayMenuList -->
            <a-table ref="tableRef" :data="displayMenuList" :loading="loading" row-key="id" column-resizable
                @select="onTableSelect"
                :row-selection="{ type: 'checkbox', showCheckedAll: true }" v-model:selectedKeys="selectedKeys"
                :bordered="{ cell: true }" show-empty-tree :pagination="false" size="medium"
                :scroll="{ x: '100%', y: '100%' }">
                <template #columns>
                    <a-table-column title="菜单名称" :width="200" tooltip ellipsis>
                        <template #cell="{ record }">
                            <a-space>
                                <div>{{ $t(`menu.${record.title}`) }}</div>
                                <a-badge v-if="record.apis && record.apis.length > 0" :count="record.apis.length"
                                    :max-count="99"></a-badge>
                            </a-space>
                        </template>
                    </a-table-column>
                    <a-table-column title="ID" data-index="id" :width="100" tooltip ellipsis></a-table-column>
                    <a-table-column title="类型" align="center" :width="70">
                        <template #cell="{ record }">
                            <a-tag v-if="record.type == 1" bordered size="small" color="purple">目录</a-tag>
                            <a-tag v-else-if="record.type == 2" bordered size="small" color="green">菜单</a-tag>
                            <a-tag v-else bordered size="small" color="gray">按钮</a-tag>
                        </template>
                    </a-table-column>
                    <!-- <a-table-column title="图标" align="center" :width="50">
            <template #cell="{ record }">
              <MenuItemIcon :svg-icon="record.svgIcon" :icon="record.icon" />
            </template>
          </a-table-column> -->
                    <a-table-column title="路由路径" data-index="path" :width="150" tooltip ellipsis></a-table-column>
                    <a-table-column title="路由名称" data-index="name" :width="100" tooltip ellipsis></a-table-column>
                    <a-table-column title="组件路径" :width="150" tooltip ellipsis>
                        <template #cell="{ record }">
                            {{ record.redirect ? record.redirect : record.component }}
                        </template>
                    </a-table-column>
                    <a-table-column title="权限标识" tooltip :width="150" ellipsis>
                        <template #cell="{ record }">
                            {{ record.permission }}
                        </template>
                    </a-table-column>
                    <a-table-column title="排序" align="center" :width="80">
                        <template #cell="{ record }">
                            {{ record.sort }}
                        </template>
                    </a-table-column>
                    <a-table-column title="是否隐藏" align="center" :width="100">
                        <template #cell="{ record }">
                            <a-space>
                                <a-tag bordered size="small" color="arcoblue" v-if="record.hide">是</a-tag>
                                <a-tag bordered size="small" color="red" v-else>否</a-tag>
                            </a-space>
                        </template>
                    </a-table-column>
                    <a-table-column title="是否禁用" align="center" :width="100">
                        <template #cell="{ record }">
                            <a-space>
                                <a-tag bordered size="small" color="arcoblue" v-if="record.disable">是</a-tag>
                                <a-tag bordered size="small" color="red" v-else>否</a-tag>
                            </a-space>
                        </template>
                    </a-table-column>
                    <a-table-column title="是否缓存" align="center" :width="100">
                        <template #cell="{ record }">
                            <a-space>
                                <a-tag bordered size="small" color="arcoblue" v-if="record.keepAlive">是</a-tag>
                                <a-tag bordered size="small" color="red" v-else>否</a-tag>
                            </a-space>
                        </template>
                    </a-table-column>
                    <a-table-column title="是否外链" align="center" :width="100">
                        <template #cell="{ record }">
                            <a-space>
                                <a-tag bordered size="small" color="arcoblue" v-if="record.link">是</a-tag>
                                <a-tag bordered size="small" color="red" v-else>否</a-tag>
                            </a-space>
                        </template>
                    </a-table-column>
                    <a-table-column title="是否全屏" align="center" :width="100">
                        <template #cell="{ record }">
                            <a-space>
                                <a-tag bordered size="small" color="arcoblue" v-if="record.isFull">是</a-tag>
                                <a-tag bordered size="small" color="red" v-else>否</a-tag>
                            </a-space>
                        </template>
                    </a-table-column>
                    <a-table-column title="操作" align="center" :width="280"  :fixed="isMobile ? '' : 'right'">
                        <template #cell="{ record }">
                            <a-space>
                                <a-link status="warning" @click="onAssignApi(record)"
                                    v-hasPerm="['system:menu:setMenuApis']">
                                    <span>API权限</span>
                                </a-link>
                                <a-link v-if="record.type != 3" @click="onCurrentAdd(record)"
                                    v-hasPerm="['system:menu:add']">
                                    <template #icon><icon-plus /></template>
                                    <span>新增</span>
                                </a-link>
                                <a-link @click="onUpdate(record)" v-hasPerm="['system:menu:edit']">
                                    <template #icon><icon-edit /></template>
                                    <span>修改</span>
                                </a-link>
                                <a-popconfirm type="warning" content="确定删除该项吗?" @ok="onDelete(record)">
                                    <a-link status="danger" v-hasPerm="['system:menu:delete']">
                                        <template #icon><icon-delete /></template>
                                        <span>删除</span>
                                    </a-link>
                                </a-popconfirm>
                            </a-space>
                        </template>
                    </a-table-column>
                </template>
            </a-table>
        </div>

        <a-modal :width="layoutMode.width" v-model:visible="open" draggable @close="afterClose" :on-before-ok="handleOk"
            @cancel="afterClose">
            <template #title> {{ title }} </template>
            <div>
                <a-form ref="formRef" :layout="layoutMode.layout" auto-label-width :rules="rules" :model="addFrom">
                    <a-form-item field="type" label="菜单类型" validate-trigger="blur">
                        <a-radio-group type="button" :disabled="!!addFrom.id" v-model="addFrom.type"
                            @change="typeChange">
                            <a-radio v-for="item in menuType" :key="item.value" :value="item.value">{{ item.name
                            }}</a-radio>
                        </a-radio-group>
                    </a-form-item>
                    <a-form-item field="parentId" label="上级菜单" validate-trigger="blur" >
                        <a-tree-select v-model="addFrom.parentId" :data="menuTreeData" :field-names="{
                            key: 'id',
                            title: 'i18n',
                            children: 'children'
                        }" allow-clear placeholder="请选择上级菜单"></a-tree-select>
                        <template #extra>
                            <div>未选择则默认第一级</div>
                        </template>
                    </a-form-item>
                    <a-row :gutter="24" v-if="[1, 2].includes(addFrom.type)">
                        <a-col :span="12">
                            <a-form-item field="svgIcon" label="自定义图标" validate-trigger="blur">
                                <s-select-icon type="svg" v-model="addFrom.svgIcon" />
                                <template #extra>
                                    <div>自定义图标优先级高于菜单图标</div>
                                </template>
                            </a-form-item>
                        </a-col>
                        <a-col :span="12">
                            <a-form-item field="icon" label="菜单图标" validate-trigger="blur">
                                <s-select-icon type="arco" v-model="addFrom.icon" />
                            </a-form-item>
                        </a-col>
                    </a-row>
                    <a-form-item field="title" label="菜单标题" validate-trigger="blur">
                        <a-input v-model="addFrom.title" placeholder="请输入菜单标题" allow-clear
                            @input="(e: string) => onTrim(e, 'title')" />
                        <template #extra>
                            <div>
                                优先匹配国际化Key
                                <a-typography-text code v-if="addFrom.title"> menu.{{ addFrom.title }}
                                </a-typography-text>
                                （无对应Key则直接取标题展示）
                            </div>
                        </template>
                    </a-form-item>
                    <a-form-item v-if="[1, 2].includes(addFrom.type)" field="path" label="路由路径" validate-trigger="blur">
                        <a-input v-model="addFrom.path" placeholder="请输入路由路径，如：/home" allow-clear @input="pathChange" />
                        <template #extra>
                            <div v-if="addFrom.type == 1">
                                目录路径不参与子页面地址拼接，仅作为全局唯一标识（查重、导入、备份恢复均按此匹配），并用于生成路由名称
                                <a-typography-text code v-if="addFrom.name"> {{ addFrom.name }} </a-typography-text>
                            </div>
                            <div v-else>
                                页面的完整访问地址（需含父级前缀，如 /system/user），菜单名称由路径自动生成
                                <a-typography-text code v-if="addFrom.name"> {{ addFrom.name }} </a-typography-text>
                            </div>
                        </template>
                    </a-form-item>
                    <a-form-item v-if="addFrom.type == 3" field="permission" label="权限标识" validate-trigger="blur">
                        <a-input v-model="addFrom.permission" placeholder="请输入权限标识，如：sys:btn:add" allow-clear
                            @input="(e: string) => onTrim(e, 'permission')" />
                    </a-form-item>

                    <a-form-item v-if="[1, 2].includes(addFrom.type)" field="redirect" label="路由重定向"
                        validate-trigger="blur">
                        <a-input v-model="addFrom.redirect" placeholder="请输入路由重定向" allow-clear
                            @input="(e: string) => onTrim(e, 'redirect')" />
                    </a-form-item>
                    <a-form-item v-if="addFrom.type == 2" field="component" label="组件路径" validate-trigger="blur"
                        :disabled="!!addFrom.isLink">
                        <a-input v-model="addFrom.component" placeholder="请输入组件路径" allow-clear
                            @input="(e: string) => onTrim(e, 'component')">
                            <template #prepend>@/views/</template>
                            <template #append>.vue</template>
                        </a-input>
                    </a-form-item>
                    <a-row :gutter="24">
                        <a-col :span="8" v-if="[1, 2].includes(addFrom.type)">
                            <a-form-item field="hide" label="显示状态" validate-trigger="blur">
                                <a-switch type="round" v-model="addFrom.hide" :checked-value="0"
                                    :unchecked-value="1">
                                    <template #checked> 显示 </template>
                                    <template #unchecked> 隐藏 </template>
                                </a-switch>
                            </a-form-item>
                        </a-col>
                        <a-col :span="8" v-if="[1, 2].includes(addFrom.type)">
                            <a-form-item field="disable" label="启用状态" validate-trigger="blur">
                                <a-switch type="round" v-model="addFrom.disable" :checked-value="0"
                                    :unchecked-value="1">
                                    <template #checked> 启用 </template>
                                    <template #unchecked> 禁用 </template>
                                </a-switch>
                            </a-form-item>
                        </a-col>
                        <a-col :span="8" v-if="addFrom.type == 2">
                            <a-form-item field="keepAlive" label="是否缓存" validate-trigger="blur">
                                <a-switch type="round" v-model="addFrom.keepAlive" :checked-value="1"
                                    :unchecked-value="0">
                                    <template #checked> 是 </template>
                                    <template #unchecked> 否 </template>
                                </a-switch>
                            </a-form-item>
                        </a-col>
                    </a-row>
                    <a-row :gutter="24" v-if="addFrom.type == 2">
                        <a-col :span="8">
                            <a-form-item field="affix" label="固定Tabs" validate-trigger="blur">
                                <a-switch type="round" v-model="addFrom.affix" :checked-value="1"
                                    :unchecked-value="0">
                                    <template #checked> 是 </template>
                                    <template #unchecked> 否 </template>
                                </a-switch>
                            </a-form-item>
                        </a-col>
                        <a-col :span="8">
                            <a-form-item field="isLink" label="是否外链" validate-trigger="blur">
                                <a-switch type="round" v-model="addFrom.isLink" :checked-value="1"
                                    :unchecked-value="0" @change="onIsLink">
                                    <template #checked> 是 </template>
                                    <template #unchecked> 否 </template>
                                </a-switch>
                            </a-form-item>
                        </a-col>
                        <a-col :span="8">
                            <a-form-item field="iframe" label="内嵌窗口" validate-trigger="blur"
                                :disabled="!addFrom.isLink">
                                <a-switch type="round" v-model="addFrom.iframe" :checked-value="1"
                                    :unchecked-value="0" @change="onIframe">
                                    <template #checked> 是 </template>
                                    <template #unchecked> 否 </template>
                                </a-switch>
                            </a-form-item>
                        </a-col>
                    </a-row>
                    <a-form-item field="link" label="外链路径" validate-trigger="blur"
                        v-if="addFrom.type == 2 && addFrom.isLink">
                        <a-input v-model="addFrom.link" placeholder="例如 https://www.baidu.com" allow-clear
                            @input="(value: string) => onTrim(value, 'link')" />
                    </a-form-item>
                    <a-form-item field="affix" label="全屏显示" validate-trigger="blur" v-if="addFrom.type == 2">
                        <a-switch type="round" v-model="addFrom.isFull" :checked-value="1"
                            :unchecked-value="0">
                            <template #checked> 是 </template>
                            <template #unchecked> 否 </template>
                        </a-switch>
                    </a-form-item>
                    <a-form-item field="sort" label="排序" validate-trigger="blur">
                        <a-input-number v-model="addFrom.sort" :step="1" :precision="0" :min="0" :max="9999"
                            :style="{ width: '120px' }" placeholder="请输入" mode="button" class="input-demo" />
                    </a-form-item>
                </a-form>
            </div>
        </a-modal>

        <!-- API权限分配组件 -->
        <s-api-permission v-model:visible="apiPermissionVisible" :menu-id="currentMenuRecord?.id"
            :menu-name="currentMenuRecord?.title" @success="onApiPermissionSuccess" />

        <!-- 导出模式选择对话框 -->
        <a-modal v-model:visible="exportModeVisible" title="选择导出模式" :footer="false" :mask-closable="false" :esc-to-close="false">
            <div class="import-mode-content">
                <p>请选择菜单导出模式：导出（含子节点）会包含勾选菜单及其所有下级，仅导出勾选节点只导出勾选的菜单本身。</p>
                <a-space :size="20" class="import-mode-buttons">
                    <a-button type="primary" @click="onExportWithChildren">导出（含子节点）</a-button>
                    <a-button @click="onExportCheckedOnly">仅导出勾选节点</a-button>
                </a-space>
            </div>
        </a-modal>

        <!-- 导入模式选择对话框 -->
        <a-modal v-model:visible="importModeVisible" title="选择导入模式" :footer="false" :mask-closable="false"
            :esc-to-close="false" width="520px">
            <div class="import-mode-content">
                <p class="import-mode-intro">请选择菜单导入模式：</p>
                <div class="mode-card">
                    <div class="mode-card-title">覆盖导入</div>
                    <ul>
                        <li><b>逐条匹配：</b>目录/菜单按"路由路径"、按钮按"权限标识"在数据库中查找已有记录</li>
                        <li><b>已存在则跳过：</b>匹配到时不创建、不修改，保持原样，其子级会挂到该已有菜单下继续导入</li>
                        <li><b>缺失才新建：</b>仅创建数据库中不存在的菜单（生成全新 ID，层级按导入文件重建）</li>
                        <li><b>适用场景：</b>在现有菜单基础上增量补充、合并导入文件</li>
                    </ul>
                </div>
                <div class="mode-card">
                    <div class="mode-card-title">普通导入</div>
                    <ul>
                        <li><b>先查重：</b>导入前检查库中是否已存在相同路由路径（目录/菜单）或相同权限标识（按钮），如有将报错中止，不会导入任何数据</li>
                        <li><b>全部新建：</b>检查通过后，文件中所有菜单都以全新 ID 创建，父子层级按导入文件重建；不删除、不修改任何已有菜单</li>
                        <li><b>适用场景：</b>适合导入到空菜单库，或导入文件与当前菜单数据无重叠时使用</li>
                    </ul>
                </div>
                <p class="import-mode-common">
                    两种模式均会同步补建缺失的 API（按"路径+请求方式"判重）及菜单-API 关联；整个过程在单个事务中执行，任一步失败整体回滚。
                </p>
                <a-space :size="20" class="import-mode-buttons">
                    <a-button type="primary" @click="onImportOverwrite">覆盖导入</a-button>
                    <a-button @click="onImportNormal">普通导入</a-button>
                </a-space>
            </div>
        </a-modal>

        <!-- 导入结果展示弹窗 -->
        <a-modal
            v-model:visible="importResultVisible"
            title="导入结果"
            width="800px"
            :footer="false"
        >
            <div class="import-result-content">
                <a-alert type="success" style="margin-bottom: 16px;">
                    <template #icon>
                        <icon-check-circle-fill />
                    </template>
                    导入成功！新增 {{ importResult?.totalMenus || 0 }} 个菜单，{{ importResult?.totalApis || 0 }} 个API
                </a-alert>
                
                <!-- 新增菜单列表 -->
                <div v-if="importResult?.newMenus?.length" class="result-section">
                    <h4>新增菜单</h4>
                    <a-table
                        :data="importResult.newMenus"
                        :pagination="false"
                        size="small"
                        :bordered="{ cell: true }"
                    >
                        <template #columns>
                            <a-table-column title="ID" data-index="id" :width="60" />
                            <a-table-column title="名称" data-index="title" :width="150" />
                            <a-table-column title="类型" align="center" :width="80">
                                <template #cell="{ record }">
                                    <a-tag v-if="record.type == 1" bordered size="small" color="purple">目录</a-tag>
                                    <a-tag v-else-if="record.type == 2" bordered size="small" color="green">菜单</a-tag>
                                    <a-tag v-else bordered size="small" color="gray">按钮</a-tag>
                                </template>
                            </a-table-column>
                            <a-table-column title="路径" data-index="path" :width="150" />
                            <a-table-column title="权限标识" data-index="permission" :width="150" />
                        </template>
                    </a-table>
                </div>
                
                <!-- 新增API列表 -->
                <div v-if="importResult?.newApis?.length" class="result-section" style="margin-top: 16px;">
                    <h4>新增API</h4>
                    <a-table
                        :data="importResult.newApis"
                        :pagination="false"
                        size="small"
                        :bordered="{ cell: true }"
                    >
                        <template #columns>
                            <a-table-column title="ID" data-index="id" :width="60" />
                            <a-table-column title="路径" data-index="path" :width="200" />
                            <a-table-column title="方法" align="center" :width="80">
                                <template #cell="{ record }">
                                    <a-tag :color="getMethodColor(record.method)">{{ record.method }}</a-tag>
                                </template>
                            </a-table-column>
                            <a-table-column title="描述" data-index="description" />
                        </template>
                    </a-table>
                </div>
                
                <div style="text-align: right; margin-top: 16px;">
                    <a-button type="primary" @click="importResultVisible = false">关闭</a-button>
                </div>
            </div>
        </a-modal>

        <!-- 菜单恢复弹窗（独立组件，与全新部署初始化引导页共用） -->
        <s-menu-restore-modal v-model:visible="restoreVisible" @success="getMenuList" />
    </div>
</template>

<script setup lang="ts">
import { HIDE_OPTIONS, DISABLE_OPTIONS } from "@/config/dictOptions";
import SApiPermission from "@/components/s-api-permission/index.vue";
import SMenuRestoreModal from "@/components/s-menu-restore-modal/index.vue";
import { type MenuItem, getMenuListAPI, addMenuAPI, updateMenuAPI, deleteMenuAPI, exportMenuAPI, importMenuAPI, deleteMenusAPI, backupMenuAPI, refreshPermissionsAPI, type ImportResult } from "@/api/menu";
import useGlobalProperties from "@/hooks/useGlobalProperties";
import { deepClone, getPascalCase } from "@/utils";
import { useDevicesSize } from "@/hooks/useDevicesSize";
import { Modal } from '@arco-design/web-vue';
import { useMenuLocate } from "@/hooks/useMenuLocate";
const { isMobile } = useDevicesSize();
const { consumePendingMenuId } = useMenuLocate();
const layoutMode = computed(() => {
  let info = {
    mobile: {
      width: "95%",
      layout: "vertical"
    },
    desktop: {
      width: "40%",
      layout: "horizontal"
    }
  };
  return isMobile.value ? info.mobile : info.desktop;
});



const proxy = useGlobalProperties();
// 固定字典选项统一在 @/config/dictOptions 管理；值必须用 "false"/"true" 字符串（performSearch 按此匹配 hide/disable 的 0/1）
const hideState = ref(HIDE_OPTIONS);
const disableState = ref(DISABLE_OPTIONS);
const form = ref({
    id: "",
    name: "",
    hide: "",
    disable: "",
    path: "",
    permission: ""
});
const selectedKeys = ref<number[]>([]);
// 存储所有菜单数据
const allMenuList = ref<MenuItem[]>([]);
// 显示的菜单数据（经过筛选）
const displayMenuList = ref<MenuItem[]>([]);

// 父子联动（默认关闭）：勾父自动全选子孙、勾子自动补全祖先，取消对称联动
const menuLinkage = ref(false);

// 在全量树中查找从根到目标节点的完整路径（过滤视图下节点 children 会被截断）
const findPath = (nodes: MenuItem[], targetId: number, path: MenuItem[] = []): MenuItem[] | null => {
    for (const n of nodes) {
        const next = [...path, n];
        if (n.id === targetId) return next;
        if (n.children?.length) {
            const found = findPath(n.children, targetId, next);
            if (found) return found;
        }
    }
    return null;
};

// 收集节点全部子孙 ID
const collectDescendantIds = (node: MenuItem): number[] => {
    const ids: number[] = [];
    const walk = (children?: MenuItem[] | null) =>
        children?.forEach((n) => { ids.push(n.id); walk(n.children); });
    walk(node.children);
    return ids;
};

// 勾选级联（rowKeys 为切换后的新集合，含 rowKey 即为勾选）：不改 Arco 原生 checkStrictly，
// 避免关联模式下父级仅半选/只写叶子 key 导致 selectedKeys 缺 ID（导出/备份/删除依赖完整 ID）。
// Arco 的 update:selectedKeys 在 select 事件之后发出，同步写回会被其覆盖，需 nextTick 后写回
const onTableSelect = (rowKeys: (string | number)[], rowKey: string | number, record: MenuItem) => {
    if (!menuLinkage.value) return;
    const keySet = new Set(rowKeys as number[]);
    const checked = keySet.has(Number(rowKey));
    const path = findPath(allMenuList.value, record.id);
    const node = path ? path[path.length - 1] : record;
    const ancestors = path ? path.slice(0, -1) : [];
    const descendantIds = collectDescendantIds(node);
    if (checked) {
        descendantIds.forEach((id) => keySet.add(id));
        ancestors.forEach((a) => keySet.add(a.id));
    } else {
        // 取消节点 → 清空其全部子孙；祖先子树内再无勾选项则一并取消
        descendantIds.forEach((id) => keySet.delete(id));
        [...ancestors].reverse().forEach((a) => {
            if (!collectDescendantIds(a).some((id) => keySet.has(id))) keySet.delete(a.id);
        });
    }
    nextTick(() => {
        selectedKeys.value = [...keySet];
    });
};

// 查询功能 - 在前端完成筛选，递归查找
const performSearch = () => {
    const idFilter = form.value.id?.trim();
    const nameFilter = form.value.name?.trim();
    const pathFilter = form.value.path?.trim();
    const permissionFilter = form.value.permission?.trim();
    const hideFilter = form.value.hide !== "" ? form.value.hide : null;
    const disableFilter = form.value.disable !== "" ? form.value.disable : null;

    // 如果没有筛选条件，显示所有数据
    if (!idFilter && !nameFilter && !pathFilter && !permissionFilter && hideFilter === null && disableFilter === null) {
        displayMenuList.value = [...allMenuList.value];
        // 重新展开/收起状态
        tableRef.value.expandAll(expand.value);
        return;
    }

    // 递归查找符合条件的节点
    const recursiveFilter = (menus: MenuItem[]): MenuItem[] => {
        const result: MenuItem[] = [];
        for (const menu of menus) {
            // 检查当前节点是否符合条件
            const idMatch = !idFilter || (menu.id && menu.id.toString() === idFilter);
            const nameMatch = !nameFilter || (menu.title && menu.title.includes(nameFilter));
            const pathMatch = !pathFilter || (menu.path && menu.path.includes(pathFilter));
            const permissionMatch = !permissionFilter || (menu.permission && menu.permission.includes(permissionFilter));
            // 注意：hide/disable在后端API返回的数据中均为 int8(0/1)，表单中是字符串，需要转换
            const hideMatch = hideFilter === null ||
                (hideFilter === "false" && menu.hide === 0) ||
                (hideFilter === "true" && menu.hide === 1);
            const disableMatch = disableFilter === null ||
                (disableFilter === "false" && menu.disable === 0) ||
                (disableFilter === "true" && menu.disable === 1);
            // 如果当前节点符合条件，添加到结果中，并继续处理子节点
            if (idMatch && nameMatch && pathMatch && permissionMatch && hideMatch && disableMatch) {
                const filteredMenu = { ...menu };
                if (filteredMenu.children && filteredMenu.children.length > 0) {
                    // 递归处理子节点
                    filteredMenu.children = recursiveFilter(filteredMenu.children);
                }
                result.push(filteredMenu);
            } else if (menu.children && menu.children.length > 0) {
                // 如果当前节点不符合条件，但有子节点，递归检查子节点
                const filteredChildren = recursiveFilter(menu.children);
                if (filteredChildren.length > 0) {
                    // 如果子节点中有符合条件的，将当前节点和符合条件的子节点加入结果
                    const filteredMenu = { ...menu, children: filteredChildren };
                    result.push(filteredMenu);
                }
            }
        }
        return result;
    };

    // 应用递归筛选
    displayMenuList.value = recursiveFilter(allMenuList.value);
    // 重新展开/收起状态
    tableRef.value.expandAll(expand.value);
};


// 重置查询条件
const onReset = () => {
    form.value = { id: "", name: "", hide: "", disable: "", path: "", permission: "" };
    // 重置后显示所有数据
    displayMenuList.value = [...allMenuList.value];
    // 重新展开/收起状态
    tableRef.value.expandAll(expand.value);
};

// 新增
const open = ref(false);
const rules = ref({
    parentId: [{ required: false, message: "请选择上级菜单" }],
    name: [{ required: true, message: "请输入菜单名称" }],
    title: [{ required: true, message: "请输入菜单标题" }],
    path: [{ required: true, message: "请输入路由路径" }],
    permission: [{ required: true, message: "请输入权限标识" }]
});

const menuType = ref([
    { name: "目录", value: 1 },
    { name: "菜单", value: 2 },
    { name: "按钮", value: 3 }
]);
const addFrom = ref<any>({
    type: 1,
    parentId: undefined,
    svgIcon: "",
    icon: "",
    name: "",
    title: "",
    isFull: 0,
    permission: "",
    path: "",
    redirect: "",
    component: "",
    hide: 0,
    disable: 0,
    keepAlive: 1,
    affix: 0,
    isLink: 0,
    link: "",
    iframe: 0,
    sort: 0
});

const title = ref("");
const formRef = ref();

// 新增菜单
const onAdd = () => {
    title.value = "新增菜单";
    addFrom.value.id = 0;
    open.value = true;
};
const handleOk = async () => {
    let state = await formRef.value.validate();
    if (state) return false;
    //console.log("addFrom.value", addFrom.value);
    try {
        if (!addFrom.value.id) {
            await addMenuAPI(addFrom.value);
        } else {
            await updateMenuAPI(addFrom.value);
        }
        arcoMessage("success", "提交成功");
        getMenuList();
        return true;
    } catch (error) {
        console.error(error);
    }

    return false;
};
// 关闭对话框动画结束后触发
const afterClose = () => {
    formRef.value.resetFields();
    addFrom.value = {
        type: 1,
        parentId: undefined,
        svgIcon: "",
        icon: "",
        name: "",
        title: "",
        isFull: 0,
        permission: "",
        path: "",
        redirect: "",
        component: "",
        hide: 0,
        disable: 0,
        keepAlive: 1,
        affix: 0,
        isLink: 0,
        link: "",
        iframe: 0,
        sort: 0
    };
};
// 修改
const onUpdate = (row: any) => {
    let data = deepClone(row);
    //console.log(JSON.stringify(data))
    delete data.children;
    if (data.parentId == 0) data.parentId = undefined;
    typeChange(data.type);
    //console.log(JSON.stringify(data))
    addFrom.value = data;
    title.value = "修改菜单";
    open.value = true;
};

// 新增子菜单
const onCurrentAdd = (record: any) => {
    let { id, type } = record;
    addFrom.value.id = 0;
    addFrom.value.parentId = id;
    addFrom.value.type = type == 2 ? 3 : type;
    title.value = "新增子菜单";
    open.value = true;
};

// 菜单类型
const typeChange = (val: number) => {
    rules.value.parentId[0].required = val == 3;
    formRef.value.clearValidate();
};

// 去除空格
const onTrim = (val: string, key: string) => {
    addFrom.value[key] = val.trim();
};

// 菜单名称
const pathChange = (str: string) => {
    addFrom.value.path = str.trim();
    addFrom.value.name = getPascalCase(str.trim().replace(/[./:?=&"-]/g, "_"));
};

// 是否外链
const onIsLink = (is: boolean) => {
    // 非外链
    if (!is) {
        // 关联iframe和link
        addFrom.value.iframe = 0;
        addFrom.value.link = "";
        addFrom.value.component = "";
    } else {
        // 外链
        addFrom.value.component = "link/external/external";
    }
};

// 是否内嵌外链窗口
const onIframe = (is: boolean) => {
    // 非内嵌
    if (!is) {
        // 关联iframe和link
        addFrom.value.component = "link/external/external";
    } else {
        // 内嵌
        addFrom.value.component = "link/internal/internal";
    }
};

const loading = ref(false);
const tableRef = ref();

/**
 * 过滤菜单树，排除指定ID及其子节点
 * @param nodes 菜单树节点
 * @param excludeId 要排除的菜单ID
 * @returns 过滤后的菜单树
 */
const filterMenuTreeExclude = (nodes: MenuItem[], excludeId?: number | string): MenuItem[] => {
    if (!excludeId) {
        return nodes;
    }
    return nodes
        .filter((node: any) => node.id != excludeId)
        .map((node: any) => {
            const newNode = { ...node };
            if (newNode.children && newNode.children.length > 0) {
                const filteredChildren = filterMenuTreeExclude(newNode.children, excludeId);
                if (filteredChildren.length > 0) {
                    newNode.children = filteredChildren;
                } else {
                    delete newNode.children;
                }
            }
            return newNode;
        });
};

/**
 * 用于树形选择的菜单数据计算属性
 * 自动根据当前编辑菜单ID排除该菜单及其子节点
 */
const menuTreeData = computed(() => {
    const clonedData = JSON.parse(JSON.stringify(allMenuList.value)) as MenuItem[];
    const filteredData = filterMenuTreeExclude(clonedData, addFrom.value.id);
    return filterTree(filteredData);
});

const getMenuList = async () => {
    try {
        loading.value = true;
        let { data } = await getMenuListAPI();
        // 语言翻译
        translation(data);
        // 存储所有数据
        allMenuList.value = data;
        // 初始化昺示所有数据
        displayMenuList.value = [...allMenuList.value];
        // menuTreeData 计算属性会自动响应更新
    } finally {
        loading.value = false;
    }
};

const expand = ref(false);
const onExpand = () => {
    expand.value = !expand.value;
    tableRef.value.expandAll(expand.value);
};

// 语言转化
const translation = (tree: any[]) => {
    tree.forEach((item: any) => {
        if (item.children) translation(item.children);
        if (item.title) {
            item.i18n = proxy.$t(`menu.${item.title}`);
        }
    });
};

/**
 *
 * 过滤type:3的节点，该节点是按钮权限，不显示在菜单中-用于下拉选择
 * @param {object} nodes 路由树
 * @returns 节点过滤后的路由树
 */
//const  filterTree = (nodes: Menu.MenuOptions[]) => {
const filterTree = (nodes: MenuItem[]) => {
    // 过滤当前层级的节点，排除 type 为 3 的节点
    return nodes
        .filter((node: any) => node.type !== 3)
        .map((node: any) => {
            // 创建新节点以避免修改原数据
            const newNode = { ...node };
            // 删除 icon 字段以避免传递给 a-tree-select 组件，因为 a-tree-select 期望 icon 是函数类型
            // 而我们的数据中 icon 是字符串类型
            delete newNode.icon;
            // 递归处理子节点
            if (newNode.children) {
                const filteredChildren = filterTree(newNode.children);
                if (filteredChildren.length > 0) {
                    newNode.children = filteredChildren;
                } else {
                    // 若子节点全被过滤，删除 children 属性
                    delete newNode.children;
                }
            }
            return newNode;
        });
};

const onDelete = async (row: any) => {
    try {
        await deleteMenuAPI({ id: row.id });
        getMenuList();
        arcoMessage("success", "删除成功");
    } catch (error) {
        console.error(error);
        arcoMessage("error", "删除失败");
    }
};

// 批量删除
const onBatchDelete = () => {
    if (selectedKeys.value.length === 0) {
        arcoMessage("warning", "请选择要删除的菜单");
        return;
    }

    Modal.confirm({
        title: "批量删除菜单",
        content: "注意：该操作为硬删除且会删除子级数据及关联的API数据",
        okText: "确认删除",
        cancelText: "取消",
        okButtonProps: {
            status: "danger"
        },
        onOk: async () => {
            try {
                await deleteMenusAPI(selectedKeys.value);
                selectedKeys.value = [];
                getMenuList();
                arcoMessage("success", "批量删除成功");
            } catch (error) {
                console.error(error);
                arcoMessage("error", "批量删除失败");
            }
        }
    });
};

// 刷新用户权限:重建所有角色的 casbin API 权限+按用户角色关联同步用户角色绑定(缺失的补上、多余的移除),
// 用于修复手工 SQL 建号/授权只落业务表未写 casbin 等场景的权限漂移
const onRefreshPermissions = () => {
    Modal.confirm({
        title: "刷新用户权限",
        content: "将重建所有角色的接口权限，并按用户角色关联同步角色绑定：缺失的补上、多余的移除。确认执行？",
        okText: "确认刷新",
        cancelText: "取消",
        onOk: async () => {
            try {
                const res = await refreshPermissionsAPI();
                const d = res.data;
                arcoMessage(
                    "success",
                    `已刷新 ${d?.roleCount ?? 0} 个角色 / ${d?.policyCount ?? 0} 条权限规则 / 用户角色绑定 补${d?.bindingAdded ?? 0} 清${d?.bindingRemoved ?? 0}`
                );
            } catch (error) {
                console.error(error);
                arcoMessage("error", "刷新用户权限失败");
            }
        }
    });
};

// API权限分配相关状态
const apiPermissionVisible = ref(false);
const currentMenuRecord = ref<any>(null);

// 抽屉关闭后清空当前菜单记录
watch(apiPermissionVisible, val => {
    if (!val) currentMenuRecord.value = null;
});

// 分配API权限
const onAssignApi = (record: any) => {
    currentMenuRecord.value = record;
    apiPermissionVisible.value = true;
};

// API权限分配/移除成功回调（组件内已有轻提示）
const onApiPermissionSuccess = () => {
    getMenuList();
};



// 导出菜单 - 校验勾选后打开导出模式选择弹窗
const exportModeVisible = ref(false);
const onExport = () => {
    if (selectedKeys.value.length === 0) {
        arcoMessage("warning", "请选择要导出的菜单");
        return;
    }
    exportModeVisible.value = true;
};

// 导出（含子节点）：勾选菜单及其所有下级一并导出
const onExportWithChildren = () => {
    exportModeVisible.value = false;
    performExport(true);
};

// 仅导出勾选节点：只导出勾选的菜单本身，不含下级
const onExportCheckedOnly = () => {
    exportModeVisible.value = false;
    performExport(false);
};

// 执行导出下载
const performExport = async (includeChildren: boolean) => {
    try {
        const response: any = await exportMenuAPI({ menuIds: selectedKeys.value, includeChildren });

        // 创建下载链接
        const blob = new Blob([response], { type: 'application/json' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `menu_export_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`;
        link.click();
        window.URL.revokeObjectURL(url);

        // 导出成功
        arcoMessage("success", "导出成功");
    } catch (error) {
        console.error(error);
    }
};


const fileInputRef = ref<HTMLInputElement | null>(null);
const importOverwrite = ref(false);
const importModeVisible = ref(false);

// 导入结果
const importResultVisible = ref(false);
const importResult = ref<ImportResult | null>(null);

// 获取HTTP方法颜色
const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
        'GET': 'green',
        'POST': 'blue',
        'PUT': 'orange',
        'DELETE': 'red',
        'PATCH': 'purple'
    };
    return colors[method.toUpperCase()] || 'gray';
};

// 导入菜单 - 先选择导入模式
const onImport = () => {
    importModeVisible.value = true;
};

// 覆盖导入
const onImportOverwrite = () => {
    importModeVisible.value = false;
    triggerImport(true);
};

// 普通导入
const onImportNormal = () => {
    importModeVisible.value = false;
    triggerImport(false);
};

// 触发文件选择并执行导入
const triggerImport = (overwrite: boolean) => {
    importOverwrite.value = overwrite;

    // 如果元素不存在则创建
    if (!fileInputRef.value) {
        const fileInput = document.createElement('input');
        fileInput.type = 'file';
        fileInput.accept = '.json';
        fileInput.style.display = 'none';

        // 添加change事件监听器
        fileInput.addEventListener('change', async (event) => {
            const target = event.target as HTMLInputElement;
            if (target.files && target.files.length > 0) {
                const file = target.files[0];

                // 创建FormData对象
                const formData = new FormData();
                formData.append('file', file);
                formData.append('overwrite', String(importOverwrite.value));

                try {
                    // 调用导入API，获取导入结果
                    const response = await importMenuAPI(formData);
                    
                    if (response.code === 0 && response.data) {
                        // 保存导入结果
                        importResult.value = response.data;
                        
                        // 刷新菜单列表
                        await getMenuList();
                        
                        // 显示导入结果弹窗
                        importResultVisible.value = true;
                    }
                } catch (error) {
                    console.error(error);
                }

                // 清空文件输入以允许选择相同文件
                fileInput.value = '';
            }
        });

        document.body.appendChild(fileInput);
        fileInputRef.value = fileInput;
    }

    // 触发文件选择对话框
    fileInputRef.value.click();
};

// ==================== 菜单备份 ====================
const onBackup = () => {
    // 勾选了菜单时仅备份勾选的菜单（后端自动补充其子级与父级链），未勾选时备份全部
    const menuIds = selectedKeys.value;
    const isPartial = menuIds.length > 0;
    Modal.confirm({
        title: "菜单备份",
        content: isPartial
            ? `将勾选的 ${menuIds.length} 个菜单（含其子级及父级链）备份到服务器备份目录，文件名按时间生成。`
            : "将当前全部菜单（含关联API）备份到服务器备份目录，文件名按时间生成。",
        okText: "开始备份",
        cancelText: "取消",
        onOk: async () => {
            try {
                const response = await backupMenuAPI(isPartial ? { menuIds } : undefined);
                if (response.code === 0 && response.data) {
                    arcoMessage("success", `备份成功：${response.data.filename}（共 ${response.data.menuCount} 个菜单）`);
                }
            } catch (error) {
                console.error(error);
            }
        }
    });
};

// ==================== 菜单恢复 ====================
const restoreVisible = ref(false);

// 打开恢复弹窗（列表加载与恢复逻辑在 s-menu-restore-modal 组件内）
const onRestore = () => {
    restoreVisible.value = true;
};

// 消费跨页面定位请求（如从接口管理跳转）：自动填入搜索框并执行过滤
const applyPendingMenuId = () => {
    const id = consumePendingMenuId();
    if (id == null) return;
    form.value.id = String(id);
    expand.value = true;
    performSearch();
};

onMounted(async () => {
    await getMenuList();
    applyPendingMenuId();
});

// keepAlive 缓存实例再次进入时消费；首次挂载时数据未就绪，由 onMounted 兜底
onActivated(() => {
    if (allMenuList.value.length > 0) {
        applyPendingMenuId();
    }
});

// 卸载时清理动态追加到 body 的隐藏文件输入框，防止 DOM 与事件监听残留
onUnmounted(() => {
    fileInputRef.value?.remove();
    fileInputRef.value = null;
});


</script>

<style lang="scss" scoped>
:deep(.arco-typography code) {
    font-size: 100%;
}

.import-mode-content {
    padding: 20px 0;
    text-align: center;

    .import-mode-intro {
        margin-bottom: 12px;
        color: var(--color-text-1);
        font-size: 14px;
        line-height: 1.6;
        text-align: left;
    }

    .mode-card {
        border: 1px solid var(--color-border-2);
        border-radius: 4px;
        padding: 12px 16px;
        margin-bottom: 12px;
        text-align: left;

        .mode-card-title {
            margin-bottom: 8px;
            font-size: 14px;
            font-weight: 600;
            color: var(--color-text-1);
        }

        ul {
            margin: 0;
            padding-left: 18px;

            li {
                font-size: 12px;
                line-height: 1.8;
                color: var(--color-text-2);

                b {
                    font-weight: 600;
                    color: var(--color-text-1);
                }
            }
        }
    }

    .import-mode-common {
        margin-bottom: 16px;
        font-size: 12px;
        line-height: 1.6;
        color: var(--color-text-3);
        text-align: left;
    }

    .import-mode-buttons {
        display: flex;
        justify-content: center;
    }
}

.import-result-content {
    .result-section {
        h4 {
            margin-bottom: 12px;
            font-size: 14px;
            font-weight: 600;
            color: var(--color-text-1);
        }
    }
}
</style>
