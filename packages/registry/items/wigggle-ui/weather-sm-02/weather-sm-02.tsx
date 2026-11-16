"use client";

import { Label } from "@reg/shadcn/label/label";
import {
  DEFAULT_LOCATION,
  useLocation,
} from "./use-location";
import { useWeather } from "./use-weather";
import { getWeatherIcon } from "./weather-utils";
import {
  Widget,
  WidgetContent,
  WidgetHeader,
  WidgetTitle,
} from "@reg/wigggle-ui/widget/widget";

const WidgetDemo = () => {
  const { coordinates, city, isLoading: isLoadingLocation } = useLocation();
  const { data: weather, isLoading: isLoadingWeather } = useWeather(
    coordinates?.lat ?? DEFAULT_LOCATION.lat,
    coordinates?.lon ?? DEFAULT_LOCATION.lon
  );

  const isLoading = isLoadingLocation || isLoadingWeather;

  if (isLoading) {
    return (
      <Widget>
        <WidgetContent className="flex items-center justify-center">
          <Label>
            <span className="animate-pulse">Loading...</span>
          </Label>
        </WidgetContent>
      </Widget>
    );
  }

  return (
    <Widget>
      <WidgetHeader>
        <WidgetTitle>{city || "Unknown"}</WidgetTitle>
        {weather && getWeatherIcon(weather.weatherCode, "size-5")}
      </WidgetHeader>
      <WidgetContent>
        <Label size="xxxxl">{weather?.temperature}&deg;</Label>
      </WidgetContent>
    </Widget>
  );
};

export default WidgetDemo;

export { WidgetDemo }
