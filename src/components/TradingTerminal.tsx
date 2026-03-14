"use client";

import React, { useState } from 'react';
import ChartPane from './ChartPane';
import { SettingsIcon, GridIcon, DocIcon, TrophyIcon, ChevronDown } from './icons';

export default function TradingTerminal() {
  const [selectedTicker, setSelectedTicker] = useState('AAPL');
  const [layoutType, setLayoutType] = useState('single');
  const [isLayoutMenuOpen, setIsLayoutMenuOpen] = useState(false);

  // --- Interactive State ---
  const [orderType, setOrderType] = useState('Limit');
  const [orderSide, setOrderSide] = useState('Short');
  const [price, setPrice] = useState('234');
  const [amount, setAmount] = useState('12');
  const [reduceOnly, setReduceOnly] = useState(false);
  const [tpSl, setTpSl] = useState(true);
  const [activePct, setActivePct] = useState<string | null>('MAX');
  const [activeTab, setActiveTab] = useState('Positions');
  const [toast, setToast] = useState<{message: string, type: string} | null>(null);

  // --- Mock Data State ---
  const [positions, setPositions] = useState([
    { id: 1, market: 'BTC', leverage: '20x', size: '0.04562 BTC', posValue: '$211.41', entry: '$122,425.87', mark: '$114,642.31', liq: '$114,642.31', pnl: '*** (7.42%)', pnlIsPos: true, margin: '$0.98', funding: '0.04%', fundingIsPos: true },
    { id: 2, market: 'ETH', leverage: '10x', size: '4.567 ETH', posValue: '$1,234.56', entry: '$4,443.12', mark: '$4,642.31', liq: '$5,533.02', pnl: '*** (-8.43%)', pnlIsPos: false, margin: '$1.56', funding: '-0.09%', fundingIsPos: false }
  ]);

  // --- Logic Helpers ---
  const showToast = (message: string, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handlePlaceOrder = () => {
    if (!amount || isNaN(Number(amount)) || parseFloat(amount) <= 0) {
      showToast('Please enter a valid amount', 'error');
      return;
    }
    showToast(`Successfully placed ${orderSide} ${orderType} order for ${amount} SOL`, 'success');
    setAmount('');
    setActivePct(null);
  };

  const handleClosePosition = (id: number) => {
    setPositions(positions.filter(p => p.id !== id));
    showToast('Position closed successfully', 'info');
  };

  const handleCloseAll = () => {
    if (positions.length === 0) return;
    setPositions([]);
    showToast('All open positions closed', 'info');
  };

  const handleSetPercent = (pct: string) => {
    setActivePct(pct);
    if (pct === '0%') setAmount('');
    else if (pct === '25%') setAmount('3');
    else if (pct === '50%') setAmount('6');
    else if (pct === '75%') setAmount('9');
    else if (pct === 'MAX') setAmount('12');
  };

  // Dynamic order value calculation
  const execPrice = orderType === 'Limit' ? (parseFloat(price) || 0) : 222.15;
  const computedOrderValue = (execPrice * (parseFloat(amount) || 0)).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  
  return (
    <div className="w-full min-h-screen bg-[#181A20] flex flex-col text-sm relative z-10">
      
      {/* 1. Navigation Bar */}
      <nav className="h-[56px] bg-[#23262F] flex items-center justify-between px-6 fade-in relative z-50">
        <div className="flex items-center space-x-6">
          {/* Logo */}
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#6C5DD3] to-[#45B2FF] flex items-center justify-center shadow-lg">
            <div className="w-3 h-3 bg-white rounded-full opacity-80"></div>
          </div>
          
          <div className="flex space-x-6 text-[15px] font-medium uppercase tracking-[0.04em]">
            <span className="text-white cursor-pointer hover:text-[#6C5DD3] transition-colors">Futures</span>
            <span className="text-[#B1B5C3] cursor-pointer hover:text-white transition-colors">Options</span>
            <div className="flex items-center space-x-2 cursor-pointer group">
              <span className="text-[#B1B5C3] group-hover:text-white transition-colors">Earn</span>
              <span className="bg-[#181A20] text-[#6C5DD3] text-[11px] px-2 py-0.5 rounded-full font-semibold border border-[#23262F]">45% APY</span>
            </div>
            <div className="flex items-center space-x-1 text-[#B1B5C3] cursor-pointer hover:text-white transition-colors">
              <span>More</span>
              <ChevronDown />
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-4 text-[#B1B5C3]">
          <button className="p-2 hover:text-white transition-colors"><TrophyIcon /></button>
          <button className="p-2 hover:text-white transition-colors"><DocIcon /></button>
          <button className="p-2 hover:text-white transition-colors"><SettingsIcon /></button>
          
          <div className="relative flex items-center">
             <button onClick={() => setIsLayoutMenuOpen(!isLayoutMenuOpen)} className="p-2 hover:text-white transition-colors"><GridIcon /></button>
             {isLayoutMenuOpen && (
               <>
                 <div className="fixed inset-0 z-40" onClick={() => setIsLayoutMenuOpen(false)} />
                 <div className="absolute top-[40px] right-0 w-36 bg-[#2A2D3A] border border-[#373A43] rounded-md shadow-2xl z-50 flex flex-col p-1 overflow-hidden animate-in fade-in zoom-in duration-200">
                    <button onClick={() => { setLayoutType('single'); setIsLayoutMenuOpen(false); }} className={`text-left text-xs px-3 py-2.5 hover:bg-[#373A43] rounded transition-colors font-medium ${layoutType==='single'?'text-white bg-[#373A43]':'text-[#B1B5C3]'}`}>Single</button>
                    <button onClick={() => { setLayoutType('split-v'); setIsLayoutMenuOpen(false); }} className={`text-left text-xs px-3 py-2.5 hover:bg-[#373A43] rounded transition-colors font-medium ${layoutType==='split-v'?'text-white bg-[#373A43]':'text-[#B1B5C3]'}`}>Split Vertical</button>
                    <button onClick={() => { setLayoutType('split-h'); setIsLayoutMenuOpen(false); }} className={`text-left text-xs px-3 py-2.5 hover:bg-[#373A43] rounded transition-colors font-medium ${layoutType==='split-h'?'text-white bg-[#373A43]':'text-[#B1B5C3]'}`}>Split Horizontal</button>
                    <button onClick={() => { setLayoutType('grid-4'); setIsLayoutMenuOpen(false); }} className={`text-left text-xs px-3 py-2.5 hover:bg-[#373A43] rounded transition-colors font-medium ${layoutType==='grid-4'?'text-white bg-[#373A43]':'text-[#B1B5C3]'}`}>4-Grid</button>
                 </div>
               </>
             )}
          </div>

          <div className="bg-[#181A20] hover:bg-[#2A2D3A] transition-colors border border-[#23262F] rounded-full px-4 py-1.5 flex items-center space-x-2 cursor-pointer ml-2">
            <div className="w-5 h-5 rounded-full bg-gradient-to-r from-purple-400 to-pink-500"></div>
            <span className="text-white font-mono text-[13px]">ZN7c.....YwrH</span>
          </div>
        </div>
      </nav>

      {/* 2. Stats Bar */}
      <div className="h-[48px] bg-[#181A20] border-b border-[#23262F] flex items-center px-6 overflow-x-auto whitespace-nowrap fade-in delay-100">
        <div className="flex items-center space-x-4 mr-8">
          <div className="bg-[#23262F] rounded flex items-center p-1 gap-1">
            {['AAPL', 'MSFT', 'TSLA', 'AMZN'].map(t => (
              <button 
                key={t} 
                onClick={() => setSelectedTicker(t)} 
                className={`px-3 py-1 text-xs font-bold rounded transition-all duration-200 ${selectedTicker === t ? 'bg-[#6C5DD3] text-white shadow' : 'text-[#B1B5C3] hover:text-white hover:bg-[#373A43]'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center space-x-6 text-[12px]">
          <div className="flex flex-col justify-center">
            <span className="text-[#B1B5C3] mb-0.5">Mark Price</span>
            <span className="text-[15px] font-medium text-white font-mono">222.47</span>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[#B1B5C3] mb-0.5">Index Price</span>
            <span className="text-[15px] font-medium text-white font-mono">221.32</span>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[#B1B5C3] mb-0.5">24h Change</span>
            <span className="text-[15px] font-medium text-[#00C076] font-mono">0.87%</span>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[#B1B5C3] mb-0.5">24h Volume</span>
            <span className="text-[15px] font-medium text-white font-mono">$1,455,714,862.52</span>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[#B1B5C3] mb-0.5">Open Interest</span>
            <span className="text-[15px] font-medium text-white font-mono">$391,642,970.88</span>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[#B1B5C3] mb-0.5">1h Funding</span>
            <span className="text-[15px] font-medium text-white font-mono">0.0012%</span>
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[#B1B5C3] mb-0.5">Next Funding</span>
            <span className="text-[15px] font-medium text-white font-mono">32:08</span>
          </div>
        </div>
      </div>

      {/* 3. Main Content Area */}
      <div className="flex flex-col lg:flex-row p-4 lg:p-6 gap-6 lg:gap-8 bg-[#181A20] h-[calc(100vh-104px)] overflow-hidden">
        
        {/* LEFT COLUMN: Chart & Tabs */}
        <div className="flex-1 flex flex-col min-w-0 slide-up delay-200 h-full">

          {/* Multi-Layout Chart Area */}
          <div className="flex-1 flex flex-col md:flex-row gap-4 mb-4 min-h-[300px]">
            <div className={`flex-1 grid gap-4 ${layoutType === 'single' ? 'grid-cols-1' : layoutType === 'split-h' ? 'grid-rows-2' : layoutType === 'split-v' ? 'grid-cols-2' : 'grid-cols-2 grid-rows-2'}`}>
                <ChartPane id="pane-1" ticker={selectedTicker} />
                {(layoutType === 'split-h' || layoutType === 'split-v' || layoutType === 'grid-4') && (
                    <ChartPane id="pane-2" ticker={selectedTicker === 'AAPL' ? 'MSFT' : 'TSLA'} />
                )}
                {layoutType === 'grid-4' && (
                    <>
                        <ChartPane id="pane-3" ticker="AMZN" />
                        <ChartPane id="pane-4" ticker="BTC" />
                    </>
                )}
            </div>
            {/* Recent Trades Panel */}
            <div className="w-[260px] bg-[#181A20] border border-[#23262F] rounded-[8px] flex flex-col hidden md:flex shrink-0">
              <div className="p-3 border-b border-[#23262F] flex justify-between items-center text-[13px]">
                <span className="font-medium text-[#B1B5C3]">Recent Trades</span>
                <div className="flex space-x-2">
                  <span className="text-[#B1B5C3] cursor-pointer flex items-center hover:text-white transition-colors">All <ChevronDown /></span>
                  <span className="text-[#B1B5C3] cursor-pointer flex items-center hover:text-white transition-colors"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg> All <ChevronDown /></span>
                </div>
              </div>
              <div className="px-3 py-2 flex justify-between text-[#B1B5C3] text-[12px] font-semibold tracking-wide uppercase">
                <span>Time</span>
                <div className="flex w-2/3 justify-between">
                  <span>Size {selectedTicker}</span>
                  <span>Price USD</span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto font-mono text-[12px]">
                {[
                  { t: '19:35:59', s: '6.2245', p: '229.47', type: 'down' },
                  { t: '19:35:59', s: '6.2020', p: '229.46', type: 'down' },
                  { t: '19:35:59', s: '6.1720', p: '229.43', type: 'down' },
                  { t: '19:35:59', s: '1.3526', p: '229.42', type: 'up' },
                  { t: '19:35:58', s: '0.6770', p: '229.38', type: 'down' },
                  { t: '19:35:58', s: '0.5673', p: '229.35', type: 'down' },
                  { t: '19:35:58', s: '0.5448', p: '229.30', type: 'up' },
                  { t: '19:35:58', s: '0.5223', p: '229.27', type: 'up' },
                  { t: '19:35:58', s: '0.2354', p: '229.18', type: 'down' },
                  { t: '19:35:57', s: '0.0100', p: '229.16', type: 'down' },
                  { t: '19:35:57', s: '0.0050', p: '229.12', type: 'down' },
                  { t: '19:35:57', s: '0.5881', p: '228.99', type: 'up' },
                  { t: '19:35:57', s: '11.8611', p: '228.97', type: 'up' },
                  { t: '19:35:57', s: '13.8909', p: '228.96', type: 'up' },
                  { t: '19:35:57', s: '13.9509', p: '228.94', type: 'down' },
                ].map((row, i) => (
                  <div key={i} className={`flex justify-between px-3 py-1 hover:bg-[#23262F] cursor-pointer fade-in row-stagger ${i % 2 !== 0 ? 'bg-[#181A20]' : 'bg-[#1a1c23]'}`}>
                    <span className="text-[#B1B5C3]">{row.t}</span>
                    <div className="flex w-2/3 justify-between">
                      <span className="text-white text-right w-1/2">{row.s}</span>
                      <span className={`text-right w-1/2 ${row.type === 'up' ? 'text-[#00C076]' : 'text-[#FF5B5B]'}`}>{row.p}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Tabs & Table Area */}
          <div className="bg-[#181A20] border border-[#23262F] rounded-[12px] h-[250px] shrink-0 overflow-hidden flex flex-col">
            
            {/* Table Tabs */}
            <div className="flex items-center justify-between px-4 border-b border-[#23262F] overflow-x-auto whitespace-nowrap hide-scrollbar shrink-0">
              <div className="flex space-x-6">
                {['Positions', 'Open Orders', 'Order History', 'Trade History', 'Funding History'].map((tab, i) => (
                  <button 
                    key={i} 
                    onClick={() => setActiveTab(tab)}
                    className={`py-3 text-[14px] font-medium uppercase tracking-[0.04em] tab-underline ${activeTab === tab ? 'text-white active' : 'text-[#B1B5C3] hover:text-white'}`}
                  >
                    {tab} {tab === 'Positions' && positions.length > 0 && `(${positions.length})`}
                  </button>
                ))}
              </div>
              <div className="flex space-x-3 py-3 hidden md:flex">
                <button className="flex items-center space-x-1 text-[#B1B5C3] text-[13px] hover:text-white"><span className="uppercase font-medium tracking-[0.04em]">All</span> <ChevronDown /></button>
                <button className="text-[#B1B5C3] hover:text-white"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon></svg></button>
              </div>
            </div>

            {/* Table Content */}
            <div className="overflow-auto flex-1">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead className="sticky top-0 bg-[#181A20] z-10 shadow-[0_1px_0_#23262F]">
                  <tr className="text-[#B1B5C3] text-[13px] font-semibold uppercase tracking-[0.04em]">
                    <th className="py-3 px-4 font-medium">Market</th>
                    <th className="py-3 px-2 font-medium">Size</th>
                    <th className="py-3 px-2 font-medium">Position Value</th>
                    <th className="py-3 px-2 font-medium">Entry price</th>
                    <th className="py-3 px-2 font-medium">Mark Price</th>
                    <th className="py-3 px-2 font-medium">Liq. price</th>
                    <th className="py-3 px-2 font-medium">Unrealized PnL <ChevronDown /></th>
                    <th className="py-3 px-2 font-medium">Margin</th>
                    <th className="py-3 px-2 font-medium">Funding</th>
                    <th className="py-3 px-2 font-medium">TP / SL</th>
                    <th className="py-3 px-4 text-right font-medium text-[#FF5B5B] cursor-pointer hover:underline" onClick={handleCloseAll}>Close All</th>
                  </tr>
                </thead>
                <tbody className="text-[13px]">
                  {activeTab === 'Positions' ? (
                    positions.length > 0 ? (
                      positions.map(p => (
                        <tr key={p.id} className="border-b border-[#23262F] hover:bg-[#23262F]/50 transition-colors fade-in delay-300">
                          <td className="py-3 px-4 font-semibold text-white">{p.market} <span className="text-[#B1B5C3] font-normal">{p.leverage}</span></td>
                          <td className="py-3 px-2 font-mono text-white">{p.size}</td>
                          <td className="py-3 px-2 font-mono text-white">{p.posValue}</td>
                          <td className="py-3 px-2 font-mono text-white">{p.entry}</td>
                          <td className="py-3 px-2 font-mono text-white">{p.mark}</td>
                          <td className="py-3 px-2 font-mono text-white">{p.liq}</td>
                          <td className={`py-3 px-2 font-mono flex items-center gap-1 ${p.pnlIsPos ? 'text-[#00C076]' : 'text-[#FF5B5B]'}`}>{p.pnl} <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg></td>
                          <td className="py-3 px-2 font-mono text-white">{p.margin}</td>
                          <td className={`py-3 px-2 font-mono ${p.fundingIsPos ? 'text-[#00C076]' : 'text-[#FF5B5B]'}`}>{p.funding}</td>
                          <td className="py-3 px-2 text-[#6C5DD3] cursor-pointer hover:underline flex items-center gap-1">View Orders <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex justify-end space-x-2">
                               <button className="w-6 h-6 rounded border border-[#FF5B5B] text-[#FF5B5B] flex items-center justify-center hover:bg-[#FF5B5B] hover:text-white transition-colors"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.59-9.28l5.67-5.67"></path></svg></button>
                               <button onClick={() => handleClosePosition(p.id)} className="w-6 h-6 rounded border border-[#FF5B5B] text-[#FF5B5B] flex items-center justify-center hover:bg-[#FF5B5B] hover:text-white transition-colors"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button>
                            </div>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr><td colSpan={11} className="text-center py-10 text-[#B1B5C3]">No open positions currently</td></tr>
                    )
                  ) : (
                    <tr><td colSpan={11} className="text-center py-10 text-[#B1B5C3]">No {activeTab.toLowerCase()} found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Order Form & Account */}
        <div className="w-full lg:w-[320px] flex flex-col space-y-4 slide-in-right delay-300 h-full overflow-y-auto hide-scrollbar pb-6 shrink-0">
          
          {/* Order Form Card */}
          <div className="bg-[#23262F] rounded-[12px] p-5">
            
            {/* Top Config Buttons */}
            <div className="flex space-x-3 mb-4">
              <button className="flex-1 bg-[#181A20] border border-[#373A43] hover:border-[#6C5DD3] text-white py-1.5 rounded-[6px] text-[13px] font-medium transition-colors">20x</button>
              <button className="flex-1 bg-[#181A20] border border-[#373A43] hover:border-[#6C5DD3] text-white py-1.5 rounded-[6px] text-[13px] font-medium transition-colors">Cross</button>
            </div>

            {/* Order Type Tabs */}
            <div className="flex items-center justify-between border-b border-[#373A43] mb-4 pb-2">
              <div className="flex space-x-4">
                <button onClick={() => setOrderType('Market')} className={`text-[14px] font-medium uppercase tracking-wide tab-underline ${orderType === 'Market' ? 'text-white active' : 'text-[#B1B5C3] hover:text-white'}`}>Market</button>
                <button onClick={() => setOrderType('Limit')} className={`text-[14px] font-medium uppercase tracking-wide tab-underline ${orderType === 'Limit' ? 'text-white active' : 'text-[#B1B5C3] hover:text-white'}`}>Limit</button>
              </div>
              <button className="text-[#B1B5C3] text-[12px] flex items-center hover:text-white transition-colors">Advanced <ChevronDown /></button>
            </div>

            {/* Buy / Short Toggle */}
            <div className="flex bg-[#181A20] rounded-[8px] p-1 mb-5">
              <button onClick={() => setOrderSide('Buy')} className={`flex-1 py-1.5 text-center text-[14px] font-semibold transition-colors ${orderSide === 'Buy' ? 'text-white bg-[#00C076] rounded-[6px] shadow-sm' : 'text-[#B1B5C3] hover:text-white'}`}>Buy / Long</button>
              <button onClick={() => setOrderSide('Short')} className={`flex-1 py-1.5 text-center text-[14px] font-semibold transition-colors ${orderSide === 'Short' ? 'text-white bg-[#FF5B5B] rounded-[6px] shadow-sm' : 'text-[#B1B5C3] hover:text-white'}`}>Short</button>
            </div>

            {/* Balances */}
            <div className="flex justify-between text-[13px] mb-1">
              <span className="text-[#B1B5C3]">Available to trade:</span>
              <span className="text-white font-mono">$2,234.00</span>
            </div>
            <div className="flex justify-between text-[13px] mb-4">
              <span className="text-[#B1B5C3]">Position:</span>
              <span className="text-[#00C076] font-mono">0.123</span>
            </div>

            {/* Inputs */}
            <div className="space-y-3 mb-4">
              {orderType === 'Limit' && (
                <div className="flex items-center bg-[#181A20] border border-[#373A43] focus-within:border-[#6C5DD3] rounded-[8px] px-3 py-2 transition-colors">
                  <span className="text-[#B1B5C3] text-[13px] w-24">Limit Price</span>
                  <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="bg-transparent text-white font-mono flex-1 text-right outline-none w-full" />
                  <span className="text-[#6C5DD3] text-[12px] font-semibold ml-2 bg-[#23262F] px-1.5 py-0.5 rounded cursor-pointer" onClick={() => setPrice('234')}>Mid</span>
                </div>
              )}
              
              <div className="flex items-center bg-[#181A20] border border-[#373A43] focus-within:border-[#6C5DD3] rounded-[8px] px-3 py-2 transition-colors">
                <span className="text-[#B1B5C3] text-[13px] w-20">Amount</span>
                <input type="number" value={amount} onChange={(e) => { setAmount(e.target.value); setActivePct(null); }} placeholder="0.00" className="bg-transparent text-white font-mono flex-1 text-right outline-none w-full" />
                <div className="flex items-center ml-2 text-[#B1B5C3] text-[13px] cursor-pointer hover:text-white">
                  {selectedTicker} <ChevronDown />
                </div>
              </div>
            </div>

            {/* Percentages */}
            <div className="flex justify-between mb-5">
              {['0%', '25%', '50%', '75%', 'MAX'].map((pct, i) => (
                <button key={i} onClick={() => handleSetPercent(pct)} className={`text-[11px] font-mono py-1 px-2 rounded-[4px] transition-colors ${activePct === pct ? 'bg-[#373A43] text-white' : 'bg-[#181A20] text-[#B1B5C3] hover:bg-[#373A43] hover:text-white'}`}>
                  {pct}
                </button>
              ))}
            </div>

            {/* Checkboxes */}
            <div className="space-y-3 mb-5">
              <label className="flex items-center space-x-2 cursor-pointer group">
                <input type="checkbox" checked={reduceOnly} onChange={(e) => setReduceOnly(e.target.checked)} className="custom-checkbox" />
                <span className="text-[#B1B5C3] text-[13px] group-hover:text-white transition-colors">Reduce only</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer group">
                <input type="checkbox" checked={tpSl} onChange={(e) => setTpSl(e.target.checked)} className="custom-checkbox" />
                <span className="text-white text-[13px] font-medium">Take Profit / Stop Loss</span>
              </label>
            </div>

            {/* Action Button */}
            <button onClick={handlePlaceOrder} className={`w-full text-white font-semibold uppercase tracking-wide text-[14px] py-3 rounded-[8px] mb-5 btn-hover ${orderSide === 'Buy' ? 'bg-[#00C076] hover:bg-[#00a86b]' : 'bg-[#FF5B5B] hover:bg-[#ff4040]'}`}>
              Place {orderType} Order
            </button>

            {/* Order Summary */}
            <div className="space-y-2 text-[12px]">
              <div className="flex justify-between">
                <span className="text-[#B1B5C3]">Maximum Order Value:</span>
                <span className="text-white font-mono">$232.34</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3]">Order Value:</span>
                <span className="text-white font-mono">{computedOrderValue}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3]">Est. Liq. Price:</span>
                <span className="text-white font-mono">$223.00 → $234.00</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3]">Position Margin:</span>
                <span className="text-white font-mono">$232.44 → $5,301,495,691.80</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-[#373A43]">
                <span className="text-[#B1B5C3]">Fees:</span>
                <span className="text-[#B1B5C3] font-mono text-[11px]">Taker: 0% | Maker: 0%</span>
              </div>
            </div>
          </div>

          {/* Deposit Button */}
          <button className="w-full bg-[#6C5DD3] hover:bg-[#5a4abf] text-white font-semibold uppercase tracking-wide text-[14px] py-3 rounded-[8px] btn-hover-purple shadow-[0_4px_14px_0_rgba(108,93,211,0.39)] shrink-0">
            Deposit
          </button>

          {/* Account Overview Card */}
          <div className="bg-[#23262F] rounded-[12px] p-5 shrink-0">
            <h3 className="text-white text-[15px] font-medium mb-4">Account Overview</h3>
            <div className="space-y-3 text-[13px]">
              <div className="flex justify-between">
                <span className="text-[#B1B5C3] border-b border-dashed border-[#B1B5C3]/50 cursor-help">Trading Equity:</span>
                <span className="text-white font-mono">$400.59</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3] border-b border-dashed border-[#B1B5C3]/50 cursor-help">Unrealized PnL:</span>
                <span className="text-[#FF5B5B] font-mono">-$53.50</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3] border-b border-dashed border-[#B1B5C3]/50 cursor-help">Cross Leverage:</span>
                <span className="text-white font-mono">19.76x</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3] border-b border-dashed border-[#B1B5C3]/50 cursor-help">Cross Margin Usage:</span>
                <span className="text-white font-mono">53.36%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3] border-b border-dashed border-[#B1B5C3]/50 cursor-help">Maintenance Margin:</span>
                <span className="text-white font-mono">$100.09</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#B1B5C3] border-b border-dashed border-[#B1B5C3]/50 cursor-help">Cross Margin Ratio:</span>
                <span className="text-white font-mono">23.57%</span>
              </div>
            </div>
          </div>

        </div>
      </div>
      
      {/* Toast Notification Rendering */}
      {toast && (
        <div className="toast-container">
           <div className={`toast ${toast.type}`}>
             {toast.type === 'success' && <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>}
             {toast.type === 'error' && <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>}
             {toast.type === 'info' && <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>}
             <span>{toast.message}</span>
           </div>
        </div>
      )}
    </div>
  );
}
