// Ponte Nativa do Capacitor (GPS em 2º Plano + SMS Automático)
(function () {
  const isNative = () => !!(window.Capacitor && window.Capacitor.isNativePlatform());
  let watcherId = null;

  window.NativeBridge = {
    isNative: isNative(),

    // Inicia GPS em 2º plano com notificação fixa para o Android não encerrar o app
    async startBackgroundGPS(onLocation) {
      if (!isNative()) return false;
      const BgGeo = window.Capacitor.Plugins.BackgroundGeolocation;
      if (!BgGeo) return false;

      if (watcherId) await this.stopBackgroundGPS();

      watcherId = await BgGeo.addWatcher(
        {
          backgroundMessage: "Rastreio de voo ativo. Toque para abrir.",
          backgroundTitle: "UP Piloto em Voo",
          requestPermissions: true,
          stale: false,
          distanceFilter: 15 // atualiza a cada 15 metros
        },
        function callback(location, error) {
          if (error) {
            if (error.code === "NOT_AUTHORIZED") {
              BgGeo.openSettings();
            }
            return;
          }
          if (location && typeof onLocation === "function") {
            onLocation({
              lat: location.latitude,
              lng: location.longitude,
              alt: location.altitude || 0,
              speed: location.speed ? location.speed * 3.6 : 0, // m/s para km/h
              accuracy: location.accuracy || 0,
              timestamp: location.time || Date.now()
            });
          }
        }
      );
      return true;
    },

    async stopBackgroundGPS() {
      if (!isNative() || !watcherId) return;
      const BgGeo = window.Capacitor.Plugins.BackgroundGeolocation;
      if (BgGeo) {
        await BgGeo.removeWatcher({ id: watcherId });
      }
      watcherId = null;
    },

    // Envia SMS automático em segundo plano via chip do celular
    async sendSMS(phone, message) {
      if (!isNative()) {
        console.log("[Simulação Web SMS]", phone, message);
        return { ok: true, simulated: true };
      }
      const UpSms = window.Capacitor.Plugins.UpSms;
      if (!UpSms) throw new Error("Plugin UpSms não encontrado");

      const cleanPhone = String(phone).replace(/[^\d+]/g, "");
      return await UpSms.send({ phone: cleanPhone, message: String(message) });
    }
  };
})();
