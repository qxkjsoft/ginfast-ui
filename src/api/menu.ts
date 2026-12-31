import { http } from "@/utils/http";
import { baseUrlApi } from "./utils";
import { BaseResult } from "./types";
import { type SysApiItem } from "./sysapi";

// 菜单项
export interface MenuItem {
    id: number;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    parentId: number;
    path: string;
    name: string;
    component: string;
    permission: string;
    redirect: string;
    title: string;
    isFull: boolean;
    hide: number; // 后端 int8：0 显示 / 1 隐藏
    disable: number; // 后端 int8：0 正常 / 1 停用
    keepAlive: boolean;
    affix: boolean;
    link: string;
    iframe: boolean;
    svgIcon: string;
    icon: string;
    sort: number;
    type: number;
    createdBy: number;
    children: MenuItem[] | null;
    apis: SysApiItem[] | null;
}

export type RoutersResult = BaseResult<MenuItem[]>;

// 转换后的路由结构接口
export interface ConvertedRouteItem {
    id: number;
    parentId: number;
    path: string;
    name: string;
    component: string;
    redirect: string;
    meta: {
        title: string;
        hide: boolean;
        disable: boolean;
        keepAlive: boolean;
        affix: boolean;
        link: string;
        iframe: boolean;
        isFull: boolean;
        roles: string[];
        permission: string;
        svgIcon: string;
        icon: string;
        sort: number;
        type: number;
    };
    children: ConvertedRouteItem[] | null;
}

export type MenuListResult = BaseResult<MenuItem[]>;

/**
 * 将MenuItem数组转换为指定的路由结构函数
 * @param menuItems MenuItem数组
 * @returns 转换后的路由结构数组
 */
export const convertMenuItemsToRoutes = (menuItems: MenuItem[]): ConvertedRouteItem[] => {
    if (!menuItems || !Array.isArray(menuItems)) {
        return [];
    }
    return menuItems.map(item => {
        const convertedItem: ConvertedRouteItem = {
            // id: String(item.id),
            // parentId: String(item.parentId),
            id: item.id,
            parentId: item.parentId,
            path: item.path,
            name: item.name,
            component: item.component,
            redirect: item.redirect,
            meta: {
                title: item.title,
                hide: !!item.hide, // 后端 int8 0/1 强转布尔
                disable: !!item.disable, // 后端 int8 0/1 强转布尔
                keepAlive: item.keepAlive,
                affix: item.affix,
                link: item.link || "",
                iframe: item.iframe,
                isFull: item.isFull,
                roles: [], // 角色
                permission: item.permission,
                svgIcon: item.svgIcon,
                icon: item.icon,
                sort: item.sort,
                type: item.type
            },
            children: null
        };

        // 递归处理子级菜单
        if (item.children && Array.isArray(item.children) && item.children.length > 0) {
            convertedItem.children = convertMenuItemsToRoutes(item.children);
        }
        return convertedItem;
    });
};

// 获取当前用户有权限的菜单数据不含按钮
export const getRoutersAPI = () => {
    return http.request<RoutersResult>("get", baseUrlApi("sysMenu/getRouters"));
};

// 获取完整的菜单列表
export const getMenuListAPI = () => {
    return http.request<MenuListResult>("get", baseUrlApi("sysMenu/getMenuList"));
};

// 新增
export const addMenuAPI = (data: any) => {
    return http.request<BaseResult>("post", baseUrlApi("sysMenu/add"), { data });
};

// 修改
export const updateMenuAPI = (data: any) => {
    return http.request<BaseResult>("put", baseUrlApi("sysMenu/edit"), { data });
};

// 删除
export const deleteMenuAPI = (data: any) => {
    return http.request<BaseResult>("delete", baseUrlApi("sysMenu/delete"), { data });
};


// 批量删除菜单
export const deleteMenusAPI = (menuIds: number[]) => {
    return http.request<BaseResult>("delete", baseUrlApi("sysMenu/batchDelete"), { data: {menuIds}});
};

// 刷新用户权限的逐角色汇总
export interface RolePermissionSummary {
    roleId: number;
    roleName: string;
    apiCount: number; // 该角色重建后的接口权限数
}

export interface RefreshPermissionsResult {
    roles: RolePermissionSummary[];
    roleCount: number;
    policyCount: number; // 重建后的接口权限规则总数
    bindingAdded: number; // 补建的用户角色绑定数
    bindingRemoved: number; // 清理的失效用户角色绑定数
}

// 刷新用户权限(重建所有角色的 casbin API 权限+按用户角色关联同步用户角色绑定,缺失的补上、多余的移除)
export const refreshPermissionsAPI = () => {
    return http.request<BaseResult<RefreshPermissionsResult>>("post", baseUrlApi("sysMenu/refreshPermissions"));
};



// 导出菜单（params: { menuIds: number[], includeChildren?: boolean }；includeChildren 为 false 时仅导出勾选节点本身，默认含所有子级）
export const exportMenuAPI = (params: any) => {
    return http.request("get", baseUrlApi("sysMenu/export"), {
        params,
        responseType: "blob"
    })
};

// 导入菜单信息
export interface ImportMenuInfo {
    id: number;
    name: string;
    title: string;
    type: number;      // 1:目录 2:菜单 3:按钮
    path: string;
    permission: string;
    parentId: number;
}

// 导入API信息
export interface ImportApiInfo {
    id: number;
    path: string;
    method: string;
    description: string;
}

// 导入结果
export interface ImportResult {
    newMenus: ImportMenuInfo[];
    newApis: ImportApiInfo[];
    totalMenus: number;
    totalApis: number;
}

// 导入菜单
export const importMenuAPI = (data: FormData) => {
    return http.request<BaseResult<ImportResult>>("post", baseUrlApi("sysMenu/import"), {
        data,
        headers: {
            "Content-Type": "multipart/form-data"
        }
    });
};

// 菜单备份结果
export interface MenuBackupResult {
    filename: string;   // 备份文件名
    menuCount: number;  // 备份的菜单总数
}

// 菜单备份文件信息
export interface MenuBackupFile {
    filename: string;  // 文件名
    size: number;      // 文件大小（字节）
    modTime: string;   // 备份时间
}

// 菜单恢复结果
export interface MenuRestoreResult extends ImportResult {
    restoredRoleMenus: number; // 重新挂载的角色菜单授权数
}

// 备份菜单到服务器（不传 menuIds 时备份全部菜单，传时仅备份勾选菜单及其子级与父级链）
export const backupMenuAPI = (data?: { menuIds?: number[] }) => {
    return http.request<BaseResult<MenuBackupResult>>("post", baseUrlApi("sysMenu/backup"), { data });
};

// 获取菜单备份文件列表
export const getMenuBackupListAPI = () => {
    return http.request<BaseResult<MenuBackupFile[]>>("get", baseUrlApi("sysMenu/backupList"));
};

// 从备份文件恢复菜单
export const restoreMenuAPI = (data: { filename: string }) => {
    return http.request<BaseResult<MenuRestoreResult>>("post", baseUrlApi("sysMenu/restore"), { data });
};

// 删除菜单备份文件（服务器至少保留一个备份文件，仅剩一个时后端拒绝删除）
export const deleteMenuBackupAPI = (data: { filename: string }) => {
    return http.request<BaseResult>("post", baseUrlApi("sysMenu/backupDelete"), { data });
};
