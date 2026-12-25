import React from 'react';

export default function App() {
  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(circle, #1e293b 0%, #0f172a 100%)',
      color: '#f8fafc',
      fontFamily: 'system-ui, sans-serif',
      textAlign: 'center',
      padding: '20px',
      boxSizing: 'border-box',
    }}>
      <h1 style={{ fontSize: '28px', color: '#38bdf8', marginBottom: '12px' }}>
        RAGNAROK LEGACY
      </h1>
      <p style={{ fontSize: '14px', color: '#cbd5e1', marginBottom: '24px' }}>
        離線單機 MMORPG 核心架構啟動成功！
      </p>
      <div style={{
        padding: '10px 20px',
        background: '#2563eb',
        borderRadius: '8px',
        fontSize: '14px',
        fontWeight: 'bold',
      }}>
        GitHub Pages 部署管線測試通過
      </div>
    </div>
  );
}
