# data/trends.json + templates/*.tmpl 로부터 카테고리 페이지 6개 + 상세페이지 36개를 생성합니다.
# 실제 배포 후 아래 BASE_URL을 본인 도메인으로 바꿔주세요 (canonical/OG 태그·sitemap에 모두 사용돼요).
$baseUrl = "https://trenl.co.kr"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$data = Get-Content (Join-Path $root "data\trends.json") -Raw -Encoding UTF8 | ConvertFrom-Json
$detailTmpl = Get-Content (Join-Path $root "templates\detail.html.tmpl") -Raw -Encoding UTF8
$catTmpl = Get-Content (Join-Path $root "templates\category.html.tmpl") -Raw -Encoding UTF8

$catMeta = [ordered]@{
  fashion = @{ label='패션'; colorVar='--c-fashion'; icon='👗'; desc='요즘 옷장을 채우고 있는 스타일들' }
  beauty  = @{ label='뷰티'; colorVar='--c-beauty';  icon='💄'; desc='피부부터 향까지, 요즘 관심사' }
  food    = @{ label='푸드'; colorVar='--c-food';    icon='🍜'; desc='지금 가장 많이 이야기되는 맛' }
  travel  = @{ label='여행'; colorVar='--c-travel';  icon='✈️'; desc='요즘 여행자들이 향하는 곳' }
  tech    = @{ label='테크'; colorVar='--c-tech';    icon='📱'; desc='일상을 편하게 만들어주는 요즘 아이템' }
  life    = @{ label='라이프'; colorVar='--c-life';  icon='🏡'; desc='일상을 조금 더 나답게 채우는 습관들' }
  meme    = @{ label='밈·챌린지'; colorVar='--c-meme'; icon='🎬'; desc='요즘 SNS를 뒤덮은 숏폼 콘텐츠들' }
}
$catOrder = @('fashion','beauty','food','travel','tech','life','meme')

$ageLabels = @{ '10s'='10대'; '20s'='20대'; '30s'='30대'; '40s'='40대'; '50s'='50대+' }
$genderLabels = @{ 'all'='전체'; 'female'='여성'; 'male'='남성' }

function Get-DemoBadgesHtml($item) {
  $badges = @()
  foreach ($age in $item.ageGroups) { $badges += "<span class=""demo-badge"">$($ageLabels[$age])</span>" }
  $badges += "<span class=""demo-badge"">$($genderLabels[$item.gender])</span>"
  return $badges -join "`n    "
}

function Get-NavClasses($activeCat) {
  $h = @{}
  foreach ($c in $catOrder) { $h[$c] = if ($c -eq $activeCat) { 'active' } else { '' } }
  return $h
}

function Write-Utf8NoBom($path, $content) {
  [System.IO.File]::WriteAllText($path, $content, [System.Text.UTF8Encoding]::new($false))
}

function ConvertTo-JsonString($text) {
  return $text.Replace('\', '\\').Replace('"', '\"')
}

$byCat = [ordered]@{}
foreach ($c in $catOrder) { $byCat[$c] = @() }
foreach ($item in $data) { $byCat[$item.category] += $item }

$detailDir = Join-Path $root "t"
if (-not (Test-Path $detailDir)) { New-Item -ItemType Directory -Path $detailDir | Out-Null }

# ── 1) 상세페이지 36개 생성 ──────────────────────────────
foreach ($item in $data) {
  $meta = $catMeta[$item.category]
  $bodyHtml = ($item.body | ForEach-Object { "<p>$_</p>" }) -join "`n  "
  $tipsHtml = ($item.tips | ForEach-Object { "<li>$_</li>" }) -join "`n    "
  $titleEncoded = [Uri]::EscapeDataString($item.title)
  $canonicalUrl = "$baseUrl/t/$($item.slug).html"

  $demoBadgesHtml = Get-DemoBadgesHtml $item

  $nav = Get-NavClasses $item.category
  $html = $detailTmpl.
    Replace('{{TITLE}}', $item.title).
    Replace('{{META_DESC}}', $item.summary).
    Replace('{{CATEGORY_LABEL}}', $meta.label).
    Replace('{{CATEGORY_HREF}}', "$($item.category).html").
    Replace('{{CATEGORY_COLOR_VAR}}', $meta.colorVar).
    Replace('{{ICON}}', $item.icon).
    Replace('{{RANK}}', [string]$item.rank).
    Replace('{{SUMMARY}}', $item.summary).
    Replace('{{BODY_HTML}}', $bodyHtml).
    Replace('{{TIPS_HTML}}', $tipsHtml).
    Replace('{{TITLE_ENCODED}}', $titleEncoded).
    Replace('{{CANONICAL_URL}}', $canonicalUrl).
    Replace('{{TITLE_JSON}}', (ConvertTo-JsonString $item.title)).
    Replace('{{META_DESC_JSON}}', (ConvertTo-JsonString $item.summary)).
    Replace('{{DEMO_BADGES_HTML}}', $demoBadgesHtml)

  foreach ($c in $catOrder) { $html = $html.Replace("{{NAV_$($c.ToUpper())}}", $nav[$c]) }

  Write-Utf8NoBom (Join-Path $detailDir "$($item.slug).html") $html
}

# ── 2) 카테고리 페이지 6개 생성 ──────────────────────────
foreach ($cat in $catOrder) {
  $meta = $catMeta[$cat]
  $items = $byCat[$cat]
  $cardsHtml = ($items | ForEach-Object {
    $ageAttr = $_.ageGroups -join ','
    "<a class=""trend-card"" href=""t/$($_.slug).html"" data-age=""$ageAttr"" data-gender=""$($_.gender)"">`n      <div class=""trend-thumb"" style=""background:var($($meta.colorVar))"">$($_.icon)</div>`n      <div class=""trend-body"">`n        <span class=""trend-rank"">$($_.rank)위</span>`n        <h3>$($_.title)</h3>`n        <p>$($_.summary)</p>`n      </div>`n    </a>"
  }) -join "`n    "

  $nav = Get-NavClasses $cat
  $html = $catTmpl.
    Replace('{{CATEGORY_LABEL}}', $meta.label).
    Replace('{{META_DESC}}', "요즘 가장 핫한 $($meta.label) 트렌드를 모아봤어요.").
    Replace('{{CATEGORY_COLOR_VAR}}', $meta.colorVar).
    Replace('{{ICON}}', $meta.icon).
    Replace('{{CATEGORY_DESC}}', $meta.desc).
    Replace('{{CANONICAL_URL}}', "$baseUrl/$cat.html").
    Replace('{{CARDS_HTML}}', $cardsHtml)

  foreach ($c in $catOrder) { $html = $html.Replace("{{NAV_$($c.ToUpper())}}", $nav[$c]) }

  Write-Utf8NoBom (Join-Path $root "$cat.html") $html
}

# ── 3) sitemap.xml 생성 ──────────────────────────────────
$staticPages = @('index.html','fashion.html','beauty.html','food.html','travel.html','tech.html','life.html','meme.html','game.html','about.html','contact.html')
$urls = @()
foreach ($p in $staticPages) { $urls += "$baseUrl/$p" }
foreach ($item in $data) { $urls += "$baseUrl/t/$($item.slug).html" }

$today = Get-Date -Format "yyyy-MM-dd"
$urlEntries = ($urls | ForEach-Object { "  <url><loc>$_</loc><lastmod>$today</lastmod></url>" }) -join "`n"
$sitemap = "<?xml version=""1.0"" encoding=""UTF-8""?>`n<urlset xmlns=""http://www.sitemaps.org/schemas/sitemap/0.9"">`n$urlEntries`n</urlset>`n"
Write-Utf8NoBom (Join-Path $root "sitemap.xml") $sitemap

Write-Host "생성 완료: 상세페이지 $($data.Count)개, 카테고리 페이지 $($catOrder.Count)개, sitemap.xml URL $($urls.Count)개"
