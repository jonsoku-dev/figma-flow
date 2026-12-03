import React, {useEffect, useState} from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import {useLocation} from '@docusaurus/router';

const copy = {
  ko: {title: '문서 검색', placeholder: '제목이나 본문에 있는 단어를 입력하세요.',
    hint: '예: 설치, 읽기, 릴리스', empty: '일치하는 문서가 없습니다. 더 짧은 단어로 검색해 보세요.',
    count: (value) => `검색 결과 ${value}개`},
  ja: {title: 'ドキュメント検索', placeholder: '見出しや本文のキーワードを入力',
    hint: '例: インストール、読み取り、リリース', empty: '該当するページがありません。短いキーワードで検索してください。',
    count: (value) => `検索結果 ${value}件`},
};

const normalize = (value) => value.normalize('NFKC').toLowerCase();

export default function SearchPage() {
  const {i18n} = useDocusaurusContext();
  const text = copy[i18n.currentLocale];
  const {entries} = usePluginData('figma-flow-local-search');
  const location = useLocation();
  const [query, setQuery] = useState('');
  useEffect(() => setQuery(new URLSearchParams(location.search).get('q') || ''), [location.search]);
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  const results = terms.length ? entries.filter(({title, description, body}) => {
    const haystack = normalize(title + '\n' + description + '\n' + body);
    return terms.every((term) => haystack.includes(term));
  }) : [];

  return (
    <Layout title={text.title}>
      <main className="docs-portal portal-results">
        <h1>{text.title}</h1>
        <div role="search" className="portal-search">
          <input type="search" aria-label={text.title} placeholder={text.placeholder}
            value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <p role="status">{terms.length ? text.count(results.length) : text.hint}</p>
        {terms.length > 0 && results.length === 0 && <p>{text.empty}</p>}
        <ul>
          {results.map(({href, title, description}) => (
            <li key={href}>
              <Link to={href}>{title}</Link>
              {description && <p>{description}</p>}
            </li>
          ))}
        </ul>
      </main>
    </Layout>
  );
}
