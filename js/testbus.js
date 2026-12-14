/* Тестовый транспорт (только для автотестов, включается параметром ?transport=bc).
   Имитирует API PeerJS через BroadcastChannel внутри одного браузера. В обычной игре не используется. */
(function(){
  if(!/[?&]transport=bc/.test(location.search)||!window.BroadcastChannel)return;
  var bus=new BroadcastChannel('cbaige-bus');var peers={};
  function Em(){this._h={};}
  Em.prototype.on=function(e,f){(this._h[e]=this._h[e]||[]).push(f);return this;};
  Em.prototype.emit=function(e,a){(this._h[e]||[]).slice().forEach(function(f){try{f(a);}catch(x){console.error(x);}});};
  function rid(){return Math.random().toString(36).slice(2,12);}
  function Conn(peer,cid,remote){Em.call(this);this.peer=peer;this.cid=cid;this.remote=remote;this.open=false;}
  Conn.prototype=Object.create(Em.prototype);
  Conn.prototype.send=function(m){if(!this.open)return;bus.postMessage({type:'data',cid:this.cid,to:this.remote,from:this.peer.id,payload:JSON.parse(JSON.stringify(m))});};
  Conn.prototype.close=function(){if(!this.open)return;this.open=false;bus.postMessage({type:'close',cid:this.cid,to:this.remote});delete this.peer.conns[this.cid];var s=this;setTimeout(function(){s.emit('close');},0);};
  function BusPeer(id){
    Em.call(this);if(typeof id==='object')id=null;var s=this;this.id=id||rid();this.open=false;this.destroyed=false;this.disconnected=false;this.conns={};this.pending={};
    var taken=false;var onProbe=function(ev){var m=ev.data;if(m.type==='taken'&&m.id===s.id)taken=true;};bus.addEventListener('message',onProbe);
    bus.postMessage({type:'probe',id:this.id});
    setTimeout(function(){bus.removeEventListener('message',onProbe);if(taken){s.emit('error',{type:'unavailable-id'});return;}peers[s.id]=s;s.open=true;s.emit('open',s.id);},300);
    window.addEventListener('pagehide',function(){s.destroy();});
  }
  BusPeer.prototype=Object.create(Em.prototype);
  BusPeer.prototype.connect=function(to){var s=this,cid=rid(),c=new Conn(this,cid,to);this.conns[cid]=c;
    bus.postMessage({type:'connect',cid:cid,from:this.id,to:to});
    this.pending[cid]=setTimeout(function(){if(!c.open){delete s.conns[cid];s.emit('error',{type:'peer-unavailable'});}},1500);return c;};
  BusPeer.prototype.destroy=function(){if(this.destroyed)return;var s=this;Object.keys(this.conns).forEach(function(k){s.conns[k].close();});this.destroyed=true;this.open=false;delete peers[this.id];};
  BusPeer.prototype.reconnect=function(){};
  bus.onmessage=function(ev){var m=ev.data;
    if(m.type==='probe'&&peers[m.id]){bus.postMessage({type:'taken',id:m.id});return;}
    if(m.type==='connect'){var h=peers[m.to];if(!h)return;var c=new Conn(h,m.cid,m.from);c.open=true;h.conns[m.cid]=c;h.emit('connection',c);bus.postMessage({type:'accept',cid:m.cid,to:m.from});setTimeout(function(){c.emit('open');},0);return;}
    var p=peers[m.to];if(!p)return;var cn=p.conns[m.cid];if(!cn)return;
    if(m.type==='accept'){clearTimeout(p.pending[m.cid]);cn.open=true;cn.emit('open');}
    else if(m.type==='data'){cn.emit('data',m.payload);}
    else if(m.type==='close'){cn.open=false;delete p.conns[m.cid];cn.emit('close');}
  };
  window.BusPeer=BusPeer;
})();
