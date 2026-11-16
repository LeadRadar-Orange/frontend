/**
 * Columns at 1440 px: select, company, lead status, country, industry, employees, origin, sources, last analyzed,
 * plus the Watch bell and row actions. Below 1400 px the fixed columns shrink; the company name never goes below 200 px and narrower windows scroll the table sideways.
 */
export const accountsGrid =
  "grid min-w-[1040px] grid-cols-[40px_minmax(200px,1fr)_148px_56px_110px_96px_84px_88px_108px_76px] items-center px-4 min-[1400px]:grid-cols-[40px_minmax(220px,1fr)_168px_72px_140px_112px_100px_114px_128px_76px]"
