// web-base 内置组件会读取的通用多语言 key，项目语言包需要提供对应文案
export const WEB_BASE_I18N_KEYS = {
  common: {
    cancel: "common.cancel",
    close: "common.close",
    collapse: "common.collapse",
    confirm: "common.confirm",
    copied: "common.copied",
    copy: "common.copy",
    copyFailed: "common.copyFailed",
    error: "common.error",
    expand: "common.expand",
    info: "common.info",
    loading: "common.loading",
    open: "common.open",
    success: "common.success",
    warning: "common.warning"
  },
  links: {
    author: "links.author",
    hint: "links.hint",
    imagePreview: "links.imagePreview",
    licenseLoadFailed: "links.licenseLoadFailed",
    licensesSubtitle: "links.licensesSubtitle",
    noLicenses: "links.noLicenses",
    title: "links.title"
  },
  nav: {
    expandHeader: "nav.expandHeader"
  },
  settings: {
    thirdPartyLicenses: "settings.thirdPartyLicenses"
  }
} as const;

export const WEB_BASE_I18N_KEY_LIST = [
  ...Object.values(WEB_BASE_I18N_KEYS.common),
  ...Object.values(WEB_BASE_I18N_KEYS.links),
  ...Object.values(WEB_BASE_I18N_KEYS.nav),
  ...Object.values(WEB_BASE_I18N_KEYS.settings)
] as const;

export type WebBaseI18nKey = (typeof WEB_BASE_I18N_KEY_LIST)[number];
