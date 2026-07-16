const { useState, useEffect } = React;
const html = htm.bind(React.createElement);

// --- API Request Helper ---
const apiFetch = async (path, options = {}) => {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let body = options.body;
  if (body && typeof body === 'object' && !(body instanceof URLSearchParams)) {
    body = JSON.stringify(body);
  }

  const response = await fetch(path, {
    ...options,
    headers,
    body,
  });

  if (response.status === 204) {
    return null;
  }

  const data = await response.json();
  if (!response.ok) {
    let errMsg = '發生錯誤';
    if (data.detail) {
      if (Array.isArray(data.detail)) {
        errMsg = data.detail.map(err => {
          const field = err.loc[err.loc.length - 1];
          return `${field}: ${err.msg}`;
        }).join(', ');
      } else {
        errMsg = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    }
    throw new Error(errMsg);
  }
  return data;
};

// --- App Root Component ---
function App() {
  const [user, setUser] = useState(null);
  const [authTab, setAuthTab] = useState('login');
  
  // Auth Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('consumer');
  
  // Global View States
  const [shops, setShops] = useState([]);
  const [selectedShop, setSelectedShop] = useState(null);
  const [menu, setMenu] = useState([]);
  const [cart, setCart] = useState([]);
  const [orders, setOrders] = useState([]);
  
  // Consumer Inputs
  const [deliveryAddress, setDeliveryAddress] = useState('台北市信義路五段7號');
  const [orderNotes, setOrderNotes] = useState('');

  // Merchant Menu Forms
  const [newItemName, setNewItemName] = useState('');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemDesc, setNewItemDesc] = useState('');
  const [editingItem, setEditingItem] = useState(null);

  // Admin Resolve Form
  const [resolvingOrder, setResolvingOrder] = useState(null);
  const [resolveStatus, setResolveStatus] = useState('cancelled');
  const [resolveNotes, setResolveNotes] = useState('');

  // Alert State
  const [alert, setAlert] = useState(null);
  
  // Rider Tabs
  const [riderTab, setRiderTab] = useState('lobby');

  // Trigger alert helper
  const showAlert = (type, message) => {
    setAlert({ type, message });
    setTimeout(() => setAlert(null), 5000);
  };

  // Restore session
  useEffect(() => {
    const savedToken = localStorage.getItem('token');
    const savedEmail = localStorage.getItem('email');
    const savedRole = localStorage.getItem('role');
    const savedName = localStorage.getItem('name');
    
    if (savedToken && savedEmail && savedRole) {
      setUser({
        email: savedEmail,
        role: savedRole,
        name: savedName || savedEmail.split('@')[0],
        token: savedToken
      });
    }
  }, []);

  // Fetch data based on user role
  useEffect(() => {
    if (!user) return;
    
    // Fetch initial workspace datasets
    if (user.role === 'consumer') {
      fetchShops();
      fetchConsumerOrders();
    } else if (user.role === 'merchant') {
      fetchMerchantOrders();
      // Load merchant's shop and menu
      fetchMerchantShopAndMenu();
    } else if (user.role === 'rider') {
      if (riderTab === 'lobby') {
        fetchRiderLobby();
      } else {
        fetchRiderMyOrders();
      }
    } else if (user.role === 'admin') {
      fetchAdminOrders();
    }
  }, [user, riderTab]);

  // Polling hook for real-time order tracking
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      if (user.role === 'consumer') {
        fetchConsumerOrders();
      } else if (user.role === 'merchant') {
        fetchMerchantOrders();
      } else if (user.role === 'rider') {
        if (riderTab === 'lobby') {
          fetchRiderLobby();
        } else {
          fetchRiderMyOrders();
        }
      } else if (user.role === 'admin') {
        fetchAdminOrders();
      }
    }, 8000); // Poll every 8 seconds

    return () => clearInterval(interval);
  }, [user, riderTab]);

  // --- Auth Handlers ---
  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/api/v1/auth/register', {
        method: 'POST',
        body: { email, password, role, name, phone: phone || null }
      });
      showAlert('success', '註冊成功！請登入。');
      setAuthTab('login');
      setPassword('');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const loginParams = new URLSearchParams();
      loginParams.append('username', email);
      loginParams.append('password', password);

      const res = await apiFetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: loginParams
      });

      // Fetch user profile from decoded jwt claims (simulated local claims parsing)
      // Decode JWT payload locally to extract role
      const payloadBase64 = res.access_token.split('.')[1];
      const payload = JSON.parse(atob(payloadBase64));
      
      const loggedUser = {
        email: payload.sub,
        role: payload.role,
        name: name || payload.sub.split('@')[0],
        token: res.access_token
      };

      localStorage.setItem('token', res.access_token);
      localStorage.setItem('email', loggedUser.email);
      localStorage.setItem('role', loggedUser.role);
      localStorage.setItem('name', loggedUser.name);
      
      setUser(loggedUser);
      setSelectedShop(null);
      setCart([]);
      showAlert('success', `歡迎回來，${loggedUser.name}！`);
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
    setShops([]);
    setOrders([]);
    setCart([]);
    setSelectedShop(null);
    showAlert('success', '登出成功');
  };

  // --- Consumer API Actions ---
  const fetchShops = async () => {
    try {
      const data = await apiFetch('/api/v1/shops');
      setShops(data);
    } catch (err) {
      console.error(err);
    }
  };

  const selectShop = async (shop) => {
    setSelectedShop(shop);
    try {
      const data = await apiFetch(`/api/v1/shops/${shop.id}/menu`);
      setMenu(data);
    } catch (err) {
      showAlert('error', '無法載入菜單');
    }
  };

  const addToCart = (item) => {
    setCart((prevCart) => {
      const existing = prevCart.find((c) => c.item.id === item.id);
      if (existing) {
        return prevCart.map((c) => c.item.id === item.id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prevCart, { item, quantity: 1 }];
    });
    showAlert('success', `將 ${item.name} 加入購物車`);
  };

  const removeFromCart = (itemId) => {
    setCart((prevCart) => prevCart.filter((c) => c.item.id !== itemId));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    try {
      const items = cart.map((c) => ({
        menu_item_id: c.item.id,
        quantity: c.quantity
      }));
      await apiFetch('/api/v1/orders', {
        method: 'POST',
        body: {
          shop_id: selectedShop.id,
          delivery_address: deliveryAddress,
          items,
          notes: orderNotes
        }
      });
      setCart([]);
      setOrderNotes('');
      fetchConsumerOrders();
      showAlert('success', '訂單提交成功！等待店家接單。');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/cancel`, { method: 'PUT' });
      fetchConsumerOrders();
      showAlert('success', '訂單已成功取消');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  const fetchConsumerOrders = async () => {
    try {
      const data = await apiFetch('/api/v1/orders/consumer/my-orders');
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  // --- Merchant API Actions ---
  const fetchMerchantOrders = async () => {
    try {
      const data = await apiFetch('/api/v1/orders/merchant/my-orders');
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMerchantShopAndMenu = async () => {
    try {
      const shopsData = await apiFetch('/api/v1/shops');
      // For MVP, merchant automatically has one shop. Let's find theirs.
      const myShop = shopsData.find(s => s.owner_id); // Backend checks ownership, client finds own
      if (myShop) {
        setSelectedShop(myShop);
        const menuData = await apiFetch(`/api/v1/shops/${myShop.id}/menu`);
        setMenu(menuData);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddMenuItem = async (e) => {
    e.preventDefault();
    if (!selectedShop) return;
    try {
      await apiFetch(`/api/v1/shops/${selectedShop.id}/menu`, {
        method: 'POST',
        body: {
          name: newItemName,
          price: parseFloat(newItemPrice),
          description: newItemDesc,
          is_available: true
        }
      });
      setNewItemName('');
      setNewItemPrice('');
      setNewItemDesc('');
      fetchMerchantShopAndMenu();
      showAlert('success', '餐點上架成功！');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  const handleEditMenuItem = async (e) => {
    e.preventDefault();
    if (!selectedShop || !editingItem) return;
    try {
      await apiFetch(`/api/v1/shops/${selectedShop.id}/menu/${editingItem.id}`, {
        method: 'PUT',
        body: {
          name: editingItem.name,
          price: parseFloat(editingItem.price),
          description: editingItem.description,
          is_available: editingItem.is_available
        }
      });
      setEditingItem(null);
      fetchMerchantShopAndMenu();
      showAlert('success', '餐點編輯成功！');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  const handleSoftDeleteMenuItem = async (itemId) => {
    if (!selectedShop) return;
    try {
      await apiFetch(`/api/v1/shops/${selectedShop.id}/menu/${itemId}`, { method: 'DELETE' });
      fetchMerchantShopAndMenu();
      showAlert('success', '餐點已下架 (軟刪除)');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/status`, {
        method: 'PUT',
        body: { status: newStatus }
      });
      if (user.role === 'merchant') {
        fetchMerchantOrders();
      } else if (user.role === 'rider') {
        fetchRiderMyOrders();
        fetchRiderLobby();
      }
      showAlert('success', '訂單狀態已更新');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  // --- Rider API Actions ---
  const fetchRiderLobby = async () => {
    try {
      const data = await apiFetch('/api/v1/orders/rider/lobby');
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchRiderMyOrders = async () => {
    try {
      const data = await apiFetch('/api/v1/orders/rider/my-orders');
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleClaimOrder = async (orderId) => {
    try {
      await apiFetch(`/api/v1/orders/${orderId}/status`, {
        method: 'PUT',
        body: { status: 'delivering' }
      });
      setRiderTab('my-deliveries');
      showAlert('success', '接單成功！請前往店家取餐。');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  // --- Admin API Actions ---
  const fetchAdminOrders = async () => {
    try {
      const data = await apiFetch('/api/v1/admin/orders');
      setOrders(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResolveOrder = async (e) => {
    e.preventDefault();
    if (!resolvingOrder) return;
    try {
      await apiFetch(`/api/v1/admin/orders/${resolvingOrder.id}/resolve`, {
        method: 'PUT',
        body: {
          status: resolveStatus,
          notes: resolveNotes
        }
      });
      setResolvingOrder(null);
      setResolveNotes('');
      fetchAdminOrders();
      showAlert('success', '訂單爭議排解完畢');
    } catch (err) {
      showAlert('error', err.message);
    }
  };

  // Status mapping helper
  const translateStatus = (status) => {
    const statuses = {
      'created': '已下單 (待接單)',
      'preparing': '準備中 (製作餐點)',
      'ready_for_pickup': '待取餐 (已出餐)',
      'delivering': '配送中',
      'delivered': '已送達 (完成)',
      'cancelled': '已取消'
    };
    return statuses[status] || status;
  };

  return html`
    <div>
      <!-- Header -->
      <header>
        <div class="nav-container">
          <div class="logo">
            <div class="logo-icon">D</div>
            <span>外送平台 MVP</span>
          </div>
          
          ${user ? html`
            <div class="user-panel">
              <span class="badge badge-${user.role}">${user.role === 'consumer' ? '消費者' : user.role === 'merchant' ? '店家' : user.role === 'rider' ? '外送員' : '管理員'}</span>
              <span style=${{ fontWeight: '600' }}>${user.name}</span>
              <button class="btn btn-secondary btn-sm" onClick=${handleLogout}>登出</button>
            </div>
          ` : null}
        </div>
      </header>

      <!-- Main Layout -->
      <div class="container">
        
        <!-- Alerts -->
        ${alert ? html`
          <div class="alert alert-${alert.type}">
            <span>${alert.message}</span>
          </div>
        ` : null}

        <!-- Non-Logged In View (Auth Forms) -->
        ${!user ? html`
          <div class="auth-container card">
            <div class="auth-tabs">
              <div class="auth-tab ${authTab === 'login' ? 'active' : ''}" onClick=${() => setAuthTab('login')}>登入</div>
              <div class="auth-tab ${authTab === 'register' ? 'active' : ''}" onClick=${() => setAuthTab('register')}>註冊帳號</div>
            </div>

            ${authTab === 'login' ? html`
              <form onSubmit=${handleLogin}>
                <div class="form-group">
                  <label>電子信箱</label>
                  <input type="email" required value=${email} onChange=${(e) => setEmail(e.target.value)} placeholder="name@example.com" />
                </div>
                <div class="form-group">
                  <label>密碼</label>
                  <input type="password" required value=${password} onChange=${(e) => setPassword(e.target.value)} placeholder="輸入密碼" />
                </div>
                <button type="submit" class="btn btn-primary" style=${{ width: '100%', marginTop: '1rem' }}>登入系統</button>
              </form>
            ` : html`
              <form onSubmit=${handleRegister}>
                <div class="form-group">
                  <label>電子信箱</label>
                  <input type="email" required value=${email} onChange=${(e) => setEmail(e.target.value)} placeholder="name@example.com" />
                </div>
                <div class="form-group">
                  <label>使用者名稱</label>
                  <input type="text" required value=${name} onChange=${(e) => setName(e.target.value)} placeholder="您的姓名" />
                </div>
                <div class="form-group">
                  <label>密碼 (至少 4 字元)</label>
                  <input type="password" required minlength="4" value=${password} onChange=${(e) => setPassword(e.target.value)} placeholder="密碼" />
                </div>
                <div class="form-group">
                  <label>聯絡電話</label>
                  <input type="tel" value=${phone} onChange=${(e) => setPhone(e.target.value)} placeholder="0912345678 (選填)" />
                </div>
                <div class="form-group">
                  <label>註冊角色</label>
                  <select value=${role} onChange=${(e) => setRole(e.target.value)}>
                    <option value="consumer">消費者</option>
                    <option value="merchant">店家商家</option>
                    <option value="rider">外送配送員</option>
                    <option value="admin">平台管理員</option>
                  </select>
                </div>
                <button type="submit" class="btn btn-primary" style=${{ width: '100%', marginTop: '1rem' }}>註冊並創建</button>
              </form>
            `}
          </div>
        ` : html`
          
          <!-- Consumer View -->
          ${user.role === 'consumer' ? html`
            <div class="dashboard-grid">
              
              <!-- Left side: Shops & Menus -->
              <div>
                ${!selectedShop ? html`
                  <h2>合作店家清單</h2>
                  <div class="shop-grid">
                    ${shops.map((shop) => html`
                      <div class="card shop-card" onClick=${() => selectShop(shop)}>
                        <h3 style=${{ marginBottom: '0.5rem', color: 'var(--accent-indigo)' }}>${shop.name}</h3>
                        <p style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>${shop.description}</p>
                        <p style=${{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.75rem' }}>📍 ${shop.address}</p>
                      </div>
                    `)}
                    ${shops.length === 0 ? html`<p style=${{ color: 'var(--text-muted)' }}>目前沒有店家上架</p>` : null}
                  </div>
                ` : html`
                  <div>
                    <button class="btn btn-secondary btn-sm" onClick=${() => setSelectedShop(null)} style=${{ marginBottom: '1.5rem' }}>← 返回店家清單</button>
                    <h2>${selectedShop.name} - 點餐選單</h2>
                    <p style=${{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>${selectedShop.description}</p>
                    
                    <div class="menu-list">
                      ${menu.map((item) => html`
                        <div class="menu-item-row">
                          <div>
                            <h4>${item.name}</h4>
                            <p style=${{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>${item.description || '無描述'}</p>
                          </div>
                          <div style=${{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                            <span class="price-tag">$${item.price}</span>
                            <button class="btn btn-primary btn-sm" onClick=${() => addToCart(item)}>點餐</button>
                          </div>
                        </div>
                      `)}
                      ${menu.length === 0 ? html`<p style=${{ color: 'var(--text-muted)' }}>此店家目前沒有提供商品</p>` : null}
                    </div>
                  </div>
                `}

                <!-- Consumer Active Orders -->
                <div style=${{ marginTop: '3rem' }}>
                  <h2>我的歷史訂單</h2>
                  <div class="orders-list">
                    ${orders.map((order) => html`
                      <div class="card order-card status-${order.status}">
                        <div class="order-header">
                          <div>
                            <strong>訂單 ID: ${order.id.slice(0, 8)}...</strong>
                            <span style=${{ fontSize: '0.85rem', color: 'var(--text-muted)', marginLeft: '1rem' }}>
                              ${new Date(order.created_at).toLocaleString()}
                            </span>
                          </div>
                          <span class="order-status-badge status-text-${order.status}">
                            ${translateStatus(order.status)}
                          </span>
                        </div>
                        <p style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>送餐地址：${order.delivery_address}</p>
                        <p style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>訂單金額：<span class="price-tag">$${order.total_price}</span></p>
                        ${order.notes ? html`<p style=${{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>備註：${order.notes}</p>` : null}
                        
                        ${order.status === 'created' ? html`
                          <button class="btn btn-danger btn-sm" style=${{ marginTop: '1rem' }} onClick=${() => handleCancelOrder(order.id)}>取消訂單</button>
                        ` : null}
                      </div>
                    `)}
                    ${orders.length === 0 ? html`<p style=${{ color: 'var(--text-muted)' }}>尚無點餐紀錄</p>` : null}
                  </div>
                </div>
              </div>

              <!-- Right side: Shopping Cart -->
              <div>
                <div class="card cart-summary">
                  <h3>我的購物車</h3>
                  
                  <div style=${{ margin: '1.5rem 0' }}>
                    ${cart.map((c) => html`
                      <div class="cart-item">
                        <div>
                          <strong>${c.item.name}</strong> x ${c.quantity}
                        </div>
                        <div style=${{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <span>$${(parseFloat(c.item.price) * c.quantity).toFixed(2)}</span>
                          <button class="btn btn-danger btn-sm" style=${{ padding: '0.2rem 0.5rem' }} onClick=${() => removeFromCart(c.item.id)}>移除</button>
                        </div>
                      </div>
                    `)}
                    ${cart.length === 0 ? html`<p style=${{ color: 'var(--text-muted)', textAlign: 'center', padding: '1rem 0' }}>購物車是空的</p>` : null}
                  </div>

                  ${cart.length > 0 ? html`
                    <div>
                      <div class="form-group">
                        <label>配送地址</label>
                        <input type="text" value=${deliveryAddress} onChange=${(e) => setDeliveryAddress(e.target.value)} />
                      </div>
                      <div class="form-group">
                        <label>備註需求</label>
                        <textarea placeholder="例如: 去蔥, 飲料去冰" value=${orderNotes} onChange=${(e) => setOrderNotes(e.target.value)}></textarea>
                      </div>
                      <div class="cart-total">
                        <span>總計</span>
                        <span>$${cart.reduce((total, c) => total + (parseFloat(c.item.price) * c.quantity), 0).toFixed(2)}</span>
                      </div>
                      <button class="btn btn-primary" style=${{ width: '100%', marginTop: '1rem' }} onClick=${handleCheckout}>確認送出訂單 (貨到付款)</button>
                    </div>
                  ` : null}
                </div>
              </div>

            </div>
          ` : null}

          <!-- Merchant View -->
          ${user.role === 'merchant' ? html`
            <div class="dashboard-grid">
              
              <!-- Left side: Order Manager -->
              <div>
                <h2>店家訂單管理大廳</h2>
                <div class="orders-list">
                  ${orders.map((order) => html`
                    <div class="card order-card status-${order.status}">
                      <div class="order-header">
                        <div>
                          <strong>訂單 ID: ${order.id.slice(0, 8)}...</strong>
                          <span style=${{ fontSize: '0.85rem', color: 'var(--text-muted)', marginLeft: '1rem' }}>
                            ${new Date(order.created_at).toLocaleString()}
                          </span>
                        </div>
                        <span class="order-status-badge status-text-${order.status}">
                          ${translateStatus(order.status)}
                        </span>
                      </div>
                      <div style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                        <p>📍 送餐地址：${order.delivery_address}</p>
                        <p>📝 備註：${order.notes || '無'}</p>
                        <p style=${{ marginTop: '0.5rem' }}>🛍️ 餐點明細：</p>
                        <ul style=${{ paddingLeft: '1.25rem', marginTop: '0.25rem', color: 'var(--text-primary)' }}>
                          ${order.items.map(i => html`
                            <li>商品 ID: ${i.menu_item_id.slice(0, 8)}... x ${i.quantity} ($${i.unit_price})</li>
                          `)}
                        </ul>
                      </div>
                      
                      <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                        <span>總金額：<span class="price-tag">$${order.total_price}</span></span>
                        
                        <div>
                          ${order.status === 'created' ? html`
                            <div style=${{ display: 'flex', gap: '0.5rem' }}>
                              <button class="btn btn-primary btn-sm" onClick=${() => updateOrderStatus(order.id, 'preparing')}>接受訂單 (開始準備)</button>
                              <button class="btn btn-danger btn-sm" onClick=${() => updateOrderStatus(order.id, 'cancelled')}>拒絕接單</button>
                            </div>
                          ` : null}
                          ${order.status === 'preparing' ? html`
                            <button class="btn btn-primary btn-sm" onClick=${() => updateOrderStatus(order.id, 'ready_for_pickup')}>製作完成 (呼叫外送員)</button>
                          ` : null}
                        </div>
                      </div>
                    </div>
                  `)}
                  ${orders.length === 0 ? html`<p style=${{ color: 'var(--text-muted)' }}>目前沒有接收到訂單</p>` : null}
                </div>
              </div>

              <!-- Right side: Menu CRUD -->
              <div>
                <div class="card">
                  <h3>我的商品管理</h3>
                  
                  <!-- Add/Edit form -->
                  ${editingItem ? html`
                    <form onSubmit=${handleEditMenuItem} style=${{ marginTop: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
                      <h4 style=${{ color: 'var(--accent-indigo)', marginBottom: '1rem' }}>編輯餐點</h4>
                      <div class="form-group">
                        <label>餐點名稱</label>
                        <input type="text" required value=${editingItem.name} onChange=${(e) => setEditingItem({ ...editingItem, name: e.target.value })} />
                      </div>
                      <div class="form-group">
                        <label>價格</label>
                        <input type="number" required value=${editingItem.price} onChange=${(e) => setEditingItem({ ...editingItem, price: e.target.value })} />
                      </div>
                      <div class="form-group">
                        <label>餐點描述</label>
                        <textarea value=${editingItem.description || ''} onChange=${(e) => setEditingItem({ ...editingItem, description: e.target.value })}></textarea>
                      </div>
                      <div class="form-group" style=${{ flexDirection: 'row', alignItems: 'center', gap: '0.5rem' }}>
                        <input type="checkbox" checked=${editingItem.is_available} onChange=${(e) => setEditingItem({ ...editingItem, is_available: e.target.checked })} />
                        <label>供應中 (上架狀態)</label>
                      </div>
                      <div style=${{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                        <button type="submit" class="btn btn-primary btn-sm">儲存修改</button>
                        <button type="button" class="btn btn-secondary btn-sm" onClick=${() => setEditingItem(null)}>取消</button>
                      </div>
                    </form>
                  ` : html`
                    <form onSubmit=${handleAddMenuItem} style=${{ marginTop: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '1.5rem', marginBottom: '1.5rem' }}>
                      <h4 style=${{ color: 'var(--accent-indigo)', marginBottom: '1rem' }}>新增餐點</h4>
                      <div class="form-group">
                        <label>餐點名稱</label>
                        <input type="text" required value=${newItemName} onChange=${(e) => setNewItemName(e.target.value)} placeholder="例如: 滷肉飯" />
                      </div>
                      <div class="form-group">
                        <label>價格</label>
                        <input type="number" required value=${newItemPrice} onChange=${(e) => setNewItemPrice(e.target.value)} placeholder="NT$" />
                      </div>
                      <div class="form-group">
                        <label>餐點描述</label>
                        <textarea placeholder="餐點介紹..." value=${newItemDesc} onChange=${(e) => setNewItemDesc(e.target.value)}></textarea>
                      </div>
                      <button type="submit" class="btn btn-primary btn-sm" style=${{ width: '100%' }}>新增上架</button>
                    </form>
                  `}

                  <!-- Menu List -->
                  <h4>目前菜單項目</h4>
                  <div style=${{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
                    ${menu.map(item => html`
                      <div style=${{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', border: '1px solid var(--border-color)' }}>
                        <div>
                          <strong>${item.name}</strong>
                          <span style=${{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginLeft: '0.5rem' }}>$${item.price}</span>
                          ${!item.is_available ? html`<span class="badge badge-merchant" style=${{ marginLeft: '0.5rem', fontSize: '0.65rem' }}>已下架</span>` : null}
                        </div>
                        <div style=${{ display: 'flex', gap: '0.25rem' }}>
                          <button class="btn btn-secondary btn-sm" style=${{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick=${() => setEditingItem(item)}>編輯</button>
                          ${item.is_available ? html`
                            <button class="btn btn-danger btn-sm" style=${{ padding: '0.25rem 0.5rem', fontSize: '0.75rem' }} onClick=${() => handleSoftDeleteMenuItem(item.id)}>下架</button>
                          ` : null}
                        </div>
                      </div>
                    `)}
                  </div>
                </div>
              </div>

            </div>
          ` : null}

          <!-- Rider View -->
          ${user.role === 'rider' ? html`
            <div>
              <div class="auth-tabs" style=${{ maxWidth: '400px', marginBottom: '2rem' }}>
                <div class="auth-tab ${riderTab === 'lobby' ? 'active' : ''}" onClick=${() => setRiderTab('lobby')}>待接單大廳 (Lobby)</div>
                <div class="auth-tab ${riderTab === 'my-deliveries' ? 'active' : ''}" onClick=${() => setRiderTab('my-deliveries')}>我的配送任務</div>
              </div>

              ${riderTab === 'lobby' ? html`
                <div>
                  <h2>待配送接單大廳</h2>
                  <p style=${{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>這裡列出了全平台待配送的訂單，您可以自主搶單。</p>
                  
                  <div class="orders-list">
                    ${orders.map((order) => html`
                      <div class="card order-card status-ready_for_pickup">
                        <div class="order-header">
                          <strong>訂單 ID: ${order.id.slice(0, 8)}...</strong>
                          <span class="order-status-badge status-text-ready_for_pickup">待取餐</span>
                        </div>
                        <p style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>📍 配送目的地：${order.delivery_address}</p>
                        <p style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>💰 外送費與代收現金：<span class="price-tag">$${order.total_price}</span></p>
                        ${order.notes ? html`<p style=${{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>備註：${order.notes}</p>` : null}
                        
                        <button class="btn btn-primary btn-sm" style=${{ marginTop: '1.25rem' }} onClick=${() => handleClaimOrder(order.id)}>接單跑這一單</button>
                      </div>
                    `)}
                    ${orders.length === 0 ? html`<p style=${{ color: 'var(--text-muted)' }}>目前沒有待取餐的外送單，請稍後再試。</p>` : null}
                  </div>
                </div>
              ` : html`
                <div>
                  <h2>我當前的配送任務</h2>
                  <div class="orders-list">
                    ${orders.map((order) => html`
                      <div class="card order-card status-${order.status}">
                        <div class="order-header">
                          <strong>訂單 ID: ${order.id.slice(0, 8)}...</strong>
                          <span class="order-status-badge status-text-${order.status}">${translateStatus(order.status)}</span>
                        </div>
                        <p style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>📍 送餐目的地：${order.delivery_address}</p>
                        <p style=${{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>💵 代收現金金額：<span class="price-tag">$${order.total_price}</span></p>
                        
                        ${order.status === 'delivering' ? html`
                          <button class="btn btn-primary btn-sm" style=${{ marginTop: '1.25rem' }} onClick=${() => updateOrderStatus(order.id, 'delivered')}>已送達 (完成配送並收取現金)</button>
                        ` : null}
                      </div>
                    `)}
                    ${orders.length === 0 ? html`<p style=${{ color: 'var(--text-muted)' }}>您目前沒有任何配送中的任務。</p>` : null}
                  </div>
                </div>
              `}
            </div>
          ` : null}

          <!-- Admin View -->
          ${user.role === 'admin' ? html`
            <div>
              <h2>系統全局交易紀錄與排解</h2>
              
              <!-- Resolve Modal / Form if active -->
              ${resolvingOrder ? html`
                <div class="card" style=${{ margin: '1.5rem 0', borderLeft: '4px solid var(--accent-violet)' }}>
                  <h3 style=${{ color: 'var(--accent-violet)', marginBottom: '1.5rem' }}>排除爭議訂單 (ID: ${resolvingOrder.id})</h3>
                  <form onSubmit=${handleResolveOrder}>
                    <div class="form-group">
                      <label>強制變更狀態</label>
                      <select value=${resolveStatus} onChange=${(e) => setResolveStatus(e.target.value)}>
                        <option value="cancelled">強制取消 (cancelled)</option>
                        <option value="delivered">強制送達完結 (delivered)</option>
                        <option value="preparing">回復準備中 (preparing)</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label>排解原因與備註</label>
                      <textarea required placeholder="輸入排解理由..." value=${resolveNotes} onChange=${(e) => setResolveNotes(e.target.value)}></textarea>
                    </div>
                    <div style=${{ display: 'flex', gap: '0.5rem', marginTop: '1.5rem' }}>
                      <button type="submit" class="btn btn-primary btn-sm">確認執行</button>
                      <button type="button" class="btn btn-secondary btn-sm" onClick=${() => setResolvingOrder(null)}>取消</button>
                    </div>
                  </form>
                </div>
              ` : null}

              <!-- Global Orders Table -->
              <div class="card admin-table-container">
                <table>
                  <thead>
                    <tr>
                      <th>訂單 ID</th>
                      <th>金額</th>
                      <th>目的地</th>
                      <th>目前狀態</th>
                      <th>下單時間</th>
                      <th>備註與進度</th>
                      <th>操作排解</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${orders.map((order) => html`
                      <tr>
                        <td><code>${order.id.slice(0, 8)}...</code></td>
                        <td><span class="price-tag">$${order.total_price}</span></td>
                        <td>${order.delivery_address}</td>
                        <td>
                          <span class="order-status-badge status-text-${order.status}">
                            ${translateStatus(order.status)}
                          </span>
                        </td>
                        <td>${new Date(order.created_at).toLocaleString()}</td>
                        <td style=${{ fontSize: '0.8rem', color: 'var(--text-secondary)', whiteSpace: 'pre-line' }}>${order.notes || '無'}</td>
                        <td>
                          <button class="btn btn-secondary btn-sm" onClick=${() => { setResolvingOrder(order); setResolveStatus(order.status === 'cancelled' ? 'preparing' : 'cancelled'); }}>排解</button>
                        </td>
                      </tr>
                    `)}
                  </tbody>
                </table>
                ${orders.length === 0 ? html`<p style=${{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>系統中尚無交易紀錄</p>` : null}
              </div>
            </div>
          ` : null}

        `}

      </div>
    </div>
  `;
}

// Render app
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(App));
