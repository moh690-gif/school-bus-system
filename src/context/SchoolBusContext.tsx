const updateDriverStudentStatus = useCallback(
    (
      subscriptionId: string,
      studentId: string,
      nextStatus: DriverBoardingStatus,
      meta?: DriverStatusMeta
    ) => {
      const stampedAt = meta?.updatedAt ?? new Date().toLocaleString("ar-SA");
      const targetSub = subscriptions.find((s) => s.id === subscriptionId);
      const targetStudent = targetSub?.students.find((st) => st.id === studentId);

      setSubscriptions((prev) =>
        prev.map((sub) => {
          if (sub.id !== subscriptionId) return sub;
          return {
            ...sub,
            students: sub.students.map((st) =>
              st.id === studentId
                ? {
                    ...st,
                    driverStatus: nextStatus,
                    driverUpdatedAt: stampedAt,
                  }
                : st
            ),
          };
        })
      );

      if (meta?.notifyParent && targetSub && targetStudent) {
        const statusLabels: Record<DriverBoardingStatus, string> = {
          waiting: "في انتظار الحافلة",
          boarded_bus: "تم ركوب الباص",
          arrived_school: "تم وصول المدرسة",
          departed_school: "تم الخروج من المدرسة",
          delivered_home: "تم التوصيل للبيت",
        };

        const newNotification: ParentNotification = {
          id: `notif-${Date.now()}-${studentId}`,
          parentPhone: targetSub.primaryPhone,
          subscriptionId: targetSub.id,
          studentId,
          title: `تحديث رحلة الطالب: ${targetStudent.fullName}`,
          message: `${statusLabels[nextStatus]}${
            meta.busNumber ? ` — الحافلة ${meta.busNumber}` : ""
          } (${stampedAt})`,
          createdAt: stampedAt,
          read: false,
        };

        commitCoreUpdate((prev) => ({
          ...prev,
          parentNotifications: [newNotification, ...(prev.parentNotifications ?? [])],
        }));
      }
    },
    [subscriptions, commitCoreUpdate]
  );
