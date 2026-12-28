export const marketCategories = ['stocks','futures','indices'];
export const defaultSettings = {leverage:1, flat:1, percent:0, perUnit:0};
export const defaultProfile = {
  broker:'Practice broker',
  ...Object.fromEntries(marketCategories.map(category=>[category,{...defaultSettings}]))
};

export function profileFrom(row) {
  const saved=row?.broker_profile || {};
  return {
    broker:saved.broker || defaultProfile.broker,
    ...Object.fromEntries(marketCategories.map(category=>[category,{...defaultSettings,...saved[category]}])),
    revision:Number(row?.profile_revision||0)
  };
}

export function validProfile(profile) {
  if (typeof profile?.broker !== 'string' || !profile.broker.trim() || profile.broker.trim().length>80) return false;
  return marketCategories.every(category=>{
    const value=profile[category];
    return value && Number.isInteger(value.leverage) && value.leverage>=1 && value.leverage<=100 &&
      ['flat','perUnit'].every(k=>Number.isFinite(value[k])&&value[k]>=0&&value[k]<=10000&&Number.isSafeInteger(Math.round(value[k]*100))&&Math.abs(value[k]*100-Math.round(value[k]*100))<1e-6) &&
      Number.isFinite(value.percent)&&value.percent>=0&&value.percent<=10&&Math.abs(value.percent*10000-Math.round(value.percent*10000))<1e-6;
  });
}
