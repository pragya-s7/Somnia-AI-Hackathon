import { useState, useEffect } from 'react';
import Head from 'next/head';
import { ethers } from 'ethers';
import toast from 'react-hot-toast';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  Activity,
  Users,
  Brain,
  TrendingUp,
  Zap,
  Database,
} from 'lucide-react';

interface DashboardStats {
  totalAgents: number;
  activeSwarms: number;
  totalMemories: number;
  totalProposals: number;
  totalVolume: string;
}

export default function Home() {
  const [connected, setConnected] = useState(false);
  const [account, setAccount] = useState<string>('');
  const [stats, setStats] = useState<DashboardStats>({
    totalAgents: 0,
    activeSwarms: 0,
    totalMemories: 0,
    totalProposals: 0,
    totalVolume: '0',
  });
  const [loading, setLoading] = useState(false);

  // Mock data for charts
  const agentActivityData = [
    { name: 'Mon', tasks: 120 },
    { name: 'Tue', tasks: 180 },
    { name: 'Wed', tasks: 150 },
    { name: 'Thu', tasks: 220 },
    { name: 'Fri', tasks: 280 },
    { name: 'Sat', tasks: 200 },
    { name: 'Sun', tasks: 160 },
  ];

  const swarmPerformanceData = [
    { name: 'DeFi-Trading', performance: 85 },
    { name: 'Gaming-NPCs', performance: 92 },
    { name: 'Sentiment-Analysis', performance: 78 },
    { name: 'Yield-Optimization', performance: 88 },
  ];

  useEffect(() => {
    checkConnection();
    if (connected) {
      loadDashboardData();
    }
  }, [connected]);

  const checkConnection = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        const accounts = await provider.listAccounts();
        if (accounts.length > 0) {
          setConnected(true);
          setAccount(accounts[0]);
        }
      } catch (error) {
        console.error('Error checking connection:', error);
      }
    }
  };

  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        setLoading(true);
        const provider = new ethers.providers.Web3Provider(window.ethereum);
        await provider.send('eth_requestAccounts', []);
        const signer = provider.getSigner();
        const address = await signer.getAddress();

        setConnected(true);
        setAccount(address);
        toast.success('Wallet connected successfully!');
      } catch (error: any) {
        toast.error('Failed to connect wallet: ' + error.message);
      } finally {
        setLoading(false);
      }
    } else {
      toast.error('Please install MetaMask!');
    }
  };

  const loadDashboardData = async () => {
    // Mock data - replace with actual contract calls
    setStats({
      totalAgents: 156,
      activeSwarms: 12,
      totalMemories: 89,
      totalProposals: 34,
      totalVolume: '45.8',
    });
  };

  return (
    <>
      <Head>
        <title>AgentForge - AI Agent Swarms on Somnia</title>
        <meta
          name="description"
          content="Deploy and manage autonomous AI agent swarms on Somnia Blockchain"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-gray-900">
        {/* Header */}
        <header className="border-b border-gray-800">
          <div className="container mx-auto px-4 py-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold gradient-text">
                    AgentForge
                  </h1>
                  <p className="text-xs text-gray-400">
                    Powered by Somnia Blockchain
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-4">
                {connected ? (
                  <div className="flex items-center space-x-2 bg-gray-800 px-4 py-2 rounded-lg">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                    <span className="text-sm text-gray-300">
                      {account.slice(0, 6)}...{account.slice(-4)}
                    </span>
                  </div>
                ) : (
                  <button
                    onClick={connectWallet}
                    disabled={loading}
                    className="btn-primary"
                  >
                    {loading ? 'Connecting...' : 'Connect Wallet'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="container mx-auto px-4 py-8">
          {!connected ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
              <Brain className="w-24 h-24 text-purple-500 mb-6" />
              <h2 className="text-4xl font-bold text-white mb-4">
                Welcome to AgentForge
              </h2>
              <p className="text-xl text-gray-400 mb-8 max-w-2xl">
                Deploy and manage swarms of autonomous AI agents on the Somnia
                Blockchain. Connect your wallet to get started.
              </p>
              <button onClick={connectWallet} className="btn-primary text-lg">
                Connect Wallet to Continue
              </button>
            </div>
          ) : (
            <>
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="stat-label">Total Agents</h3>
                    <Users className="w-5 h-5 text-purple-500" />
                  </div>
                  <p className="stat-value">{stats.totalAgents}</p>
                  <p className="text-xs text-green-500 mt-2">+12% from last week</p>
                </div>

                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="stat-label">Active Swarms</h3>
                    <Zap className="w-5 h-5 text-blue-500" />
                  </div>
                  <p className="stat-value">{stats.activeSwarms}</p>
                  <p className="text-xs text-green-500 mt-2">+3 new today</p>
                </div>

                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="stat-label">Memory NFTs</h3>
                    <Database className="w-5 h-5 text-green-500" />
                  </div>
                  <p className="stat-value">{stats.totalMemories}</p>
                  <p className="text-xs text-blue-500 mt-2">{stats.totalVolume} ETH volume</p>
                </div>
              </div>

              {/* Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                <div className="card">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <Activity className="w-5 h-5 mr-2 text-purple-500" />
                    Agent Activity (Last 7 Days)
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={agentActivityData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="name" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: 'none',
                          borderRadius: '8px',
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey="tasks"
                        stroke="#8B5CF6"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="card">
                  <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2 text-blue-500" />
                    Swarm Performance
                  </h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={swarmPerformanceData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                      <XAxis dataKey="name" stroke="#9CA3AF" />
                      <YAxis stroke="#9CA3AF" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#1F2937',
                          border: 'none',
                          borderRadius: '8px',
                        }}
                      />
                      <Bar dataKey="performance" fill="#3B82F6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="card">
                <h3 className="text-lg font-semibold text-white mb-4">
                  Quick Actions
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <button className="btn-primary flex items-center justify-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span>Deploy Swarm</span>
                  </button>
                  <button className="btn-secondary flex items-center justify-center space-x-2">
                    <Brain className="w-4 h-4" />
                    <span>Create Agent</span>
                  </button>
                  <button className="btn-secondary flex items-center justify-center space-x-2">
                    <Database className="w-4 h-4" />
                    <span>Browse Memories</span>
                  </button>
                  <button className="btn-secondary flex items-center justify-center space-x-2">
                    <Activity className="w-4 h-4" />
                    <span>View Proposals</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-800 mt-16">
          <div className="container mx-auto px-4 py-6">
            <div className="text-center text-gray-400 text-sm">
              <p>
                AgentForge - Built for Somnia AI Hackathon 2025 | Open Source
                Infrastructure
              </p>
              <p className="mt-2">
                5x EthDenver Winner | Powered by Somnia's 1M+ TPS
              </p>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
