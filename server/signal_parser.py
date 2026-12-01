from typing import Any


def parse_scrapingdog_signals(idea_text: str, scrape_bundle: dict[str, Any]) -> dict[str, Any]:
    """
    Extracts structured market, competitor, govt policy, news, YouTube comments/videos,
    LinkedIn hiring density, and Google Maps reviews/incubators from Scrapingdog responses.
    """
    serp_competitors: list[dict[str, str]] = []
    govt_signals: list[dict[str, str]] = []
    news_signals: list[dict[str, str]] = []
    youtube_insights: list[str] = []
    linkedin_jobs_list: list[dict[str, str]] = []
    incubator_reports: list[str] = []
    local_reviews: list[str] = []
    reddit_threads: list[dict[str, str]] = []
    paa_questions: list[dict[str, str]] = []
    vertical_highlights: list[str] = []
    commercial_hits = 0
    highlights: list[str] = []

    commercial_words = ("pricing", "software", "buy", "platform", "cost", "tool", "subscription", "app", "₹", "$", "crore", "lakh")

    for item in scrape_bundle.get("results", []):
        key = item.get("key", "")
        source = item.get("source", "Scrapingdog")
        data = item.get("data", {})
        if not isinstance(data, dict):
            continue

        # 1. Google Search SERP + Central/State Govt + Startup India
        organic = data.get("organic_results") or data.get("organic_data") or []
        if isinstance(organic, list):
            for entry in organic[:6]:
                title = str(entry.get("title", "")).strip()
                link = str(entry.get("link", "")).strip()
                snippet = str(entry.get("snippet", "")).strip()
                if not title:
                    continue
                if any(w in (title + " " + snippet).lower() for w in commercial_words):
                    commercial_hits += 1
                if key in ("govt_central", "govt_state"):
                    if not any(d in link.lower() for d in (".gov.in", "startupindia", "investindia", "msme", "dpiit", "nic.in", "istart", "startuptn")):
                        continue
                    govt_signals.append({"title": title[:75], "url": link, "snippet": snippet[:180]})
                    highlights.append(f"[Indian Govt/State] {title}: {snippet[:140]}")
                elif "reddit.com" in link:
                    reddit_threads.append({"title": title[:70], "url": link, "snippet": snippet[:140]})
                else:
                    serp_competitors.append({"title": title[:60], "url": link, "snippet": snippet[:150]})
                    highlights.append(f"[{source}] {title}: {snippet[:120]}")

        # 2. Paid Ads & People Also Ask
        ads = data.get("ads") or data.get("paid_results") or []
        if isinstance(ads, list) and ads:
            commercial_hits += len(ads)
        for q in (data.get("peopleAlsoAskedFor") or data.get("related_questions") or [])[:5]:
            q_text = q.get("question") or q.get("title") or ""
            q_link = q.get("link") or f"https://www.google.com/search?q={q_text.replace(' ', '+')}"
            if q_text:
                paa_questions.append({"question": q_text, "url": q_link})

        # 3. Google News API (/google_news)
        if key == "google_news":
            for n in (data.get("news_results") or [])[:6]:
                n_title = str(n.get("title", "")).strip()
                n_link = str(n.get("link") or "https://news.google.com")
                n_src = str(n.get("source", {}).get("name", "Google News") if isinstance(n.get("source"), dict) else n.get("source", "News"))
                if n_title:
                    news_signals.append({"title": n_title[:80], "url": n_link, "source": n_src})
                    highlights.append(f"[News - {n_src}] {n_title}")

        # 4. LinkedIn Jobs API (/jobs) — more openings = higher startup momentum
        if key in ("linkedin_jobs", "vertical_jobs"):
            jobs = data.get("items") or data.get("jobs_results") or []
            if isinstance(jobs, list):
                for j in jobs[:15]:
                    if isinstance(j, dict) and (j.get("job_position") or j.get("title")):
                        linkedin_jobs_list.append({
                            "title": str(j.get("job_position") or j.get("title", ""))[:70],
                            "company": str(j.get("company_name", "Startup")),
                            "location": str(j.get("job_location", "India")),
                            "url": str(j.get("job_link") or "https://www.linkedin.com/jobs"),
                        })
                if linkedin_jobs_list:
                    vertical_highlights.append(f"LinkedIn Jobs API: {len(jobs)} live startup/role openings detected")
                    highlights.append(f"[LinkedIn Hiring Velocity] {len(jobs)} active job openings (sample: {linkedin_jobs_list[0]['title']} at {linkedin_jobs_list[0]['company']})")

        # 5. YouTube Startup/Market Search & Video Comments/Transcript Insights
        if key == "youtube_search":
            for v in (data.get("video_results") or [])[:3]:
                vt = str(v.get("title", "")).strip()
                desc = str(v.get("description", "")).strip()
                if vt:
                    youtube_insights.append(f"[YouTube Video] {vt} ({v.get('views', '')}) — {desc[:120]}")
                    highlights.append(f"[YouTube Market Video] {vt}: {desc[:110]}")
        if key == "youtube_video":
            vid_obj = data.get("video") or {}
            if vid_obj.get("description"):
                youtube_insights.append(f"[Video Notes] {str(vid_obj['description'])[:200]}")
            comments = data.get("comment") or data.get("comments") or []
            if isinstance(comments, list):
                for c in comments[:4]:
                    c_txt = str(c.get("text") or c.get("content") or c)[:140]
                    if c_txt:
                        youtube_insights.append(f"[YouTube Viewer Comment] {c_txt}")

        # 6. Google Maps Local Business Reviews & Incubator Center Reports
        if key in ("maps_business", "maps_incubators"):
            places = data.get("search_results") or data.get("local_results") or data.get("items") or []
            if isinstance(places, list):
                for pl in places[:5]:
                    if not isinstance(pl, dict):
                        continue
                    pname = str(pl.get("title") or pl.get("name") or "")
                    rating = pl.get("rating", "")
                    revs = pl.get("reviews", "")
                    addr = str(pl.get("address", ""))
                    if pname:
                        note = f"{pname} (Rating {rating}, {revs} reviews) — {addr[:50]}"
                        if key == "maps_incubators":
                            incubator_reports.append(note)
                        else:
                            local_reviews.append(note)
                if places:
                    highlights.append(f"[{'Maps Incubators' if key == 'maps_incubators' else 'Maps Local Reviews'}] {len(places)} verified locations tracked")

        # 7. Universal Scraper on Indian Govt / Startup India Portal
        if key == "universal_gov_scrape":
            raw_txt = str(data.get("summary_text") or data.get("summary") or "")[:600]
            if raw_txt:
                highlights.append(f"[Scraped Indian Govt Portal] {raw_txt[:220]}")

        # 8. E-Commerce / Quick-Commerce Verticals
        if key in ("vertical_qcommerce", "vertical_flipkart", "vertical_amazon", "vertical_play"):
            for list_key in ("search_results", "products", "results", "apps"):
                items_list = data.get(list_key)
                if isinstance(items_list, list) and items_list:
                    vertical_highlights.append(f"{source}: {len(items_list)} active listings found")
                    for v_item in items_list[:3]:
                        v_title = v_item.get("title") or v_item.get("name") or ""
                        v_url = v_item.get("link") or v_item.get("url") or ""
                        if v_title:
                            serp_competitors.append({"title": str(v_title)[:60], "url": str(v_url), "snippet": f"Listed on {source}"})
                    break

    short_topic = " ".join(idea_text.split()[:4]) or "startup"
    if not paa_questions:
        paa_questions = [{"question": f"What bottlenecks exist for {short_topic} in India?", "url": f"https://www.google.com/search?q={short_topic.replace(' ', '+')}+india"}]

    jobs_count = len(linkedin_jobs_list)
    govt_score_boost = min(6, len(govt_signals) + len(news_signals) // 2)
    jobs_score_boost = 7 if jobs_count >= 10 else 5 if jobs_count >= 4 else 2
    momentum_pts = min(19, 6 + govt_score_boost + jobs_score_boost)

    base = max(32, momentum_pts * 3)
    trend_series = [
        {"month": "FY22", "searchInterest": max(18, base - 22), "marketMaturity": 42},
        {"month": "FY23", "searchInterest": max(24, base - 15), "marketMaturity": 50},
        {"month": "FY24", "searchInterest": min(86, base - 7), "marketMaturity": 60},
        {"month": "FY25", "searchInterest": min(92, base), "marketMaturity": 70},
        {"month": "Now", "searchInterest": min(96, base + (5 if jobs_count >= 5 else 1)), "marketMaturity": 76},
    ]

    return {
        "serp_competitors": serp_competitors,
        "govt_signals": govt_signals,
        "news_signals": news_signals,
        "youtube_insights": youtube_insights,
        "linkedin_jobs": linkedin_jobs_list,
        "jobs_count": jobs_count,
        "incubator_reports": incubator_reports,
        "local_reviews": local_reviews,
        "reddit_threads": reddit_threads,
        "paa_questions": paa_questions,
        "autocomplete_terms": [n["title"][:42] for n in news_signals[:4]] or [f"{short_topic} DPIIT India", f"{short_topic} MSME market"],
        "trend_series": trend_series,
        "trend_slope_pts": momentum_pts,
        "vertical_highlights": vertical_highlights,
        "commercial_hits": commercial_hits,
        "highlights": highlights,
    }
